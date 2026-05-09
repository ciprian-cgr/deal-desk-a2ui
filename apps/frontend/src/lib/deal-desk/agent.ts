/**
 * Live agent path: Gemini with tool calling. The agent inspects the
 * deal request, calls into the corpus (cohort, customers, competitive
 * intel, industry overlays, pricing policy) via tools, and emits an
 * A2UI brief grounded in real numbers + citations.
 *
 * If the call fails or output is malformed, the route falls back to
 * the placeholder so the demo never shows an error screen.
 */

import { DEAL_DESK_CATALOG_ID } from "./catalog-id";
import type { DealDeskRequest } from "./types";
import type { A2UIComponent, A2UIMessage } from "./surfaces/builder";
import {
  surfaceIdFor,
  type InitialSurfaceResponse,
} from "./surfaces/types";
import {
  GEMINI_FUNCTION_DECLARATIONS,
  executeTool,
} from "./agent-tools";

const SYSTEM_PROMPT = `You are a deal-desk analyst at Helios Data Cloud. A salesperson submitted an exception request. Generate a decision brief that highlights what matters for THIS specific deal, grounded in real corpus data.

WORKFLOW:
1. Call tools to gather what you need: lookup_customer (for tenure/credit/history), lookup_cohort (industry comparables), lookup_competitive_intel (competitors+wins/losses), lookup_industry_overlay (compliance frameworks), read_pricing_policy (floor margins, discount authority, industry multipliers).
2. Then emit the A2UI v0.9 component JSON.

Don't call tools you don't need; e.g. a payment-terms deal probably needs customer history + pricing policy, but not industry overlay.

OUTPUT FORMAT (after all tool calls are done):
A single JSON object: { "components": [<all components>] }. Nothing else — no prose, no markdown fences.

A2UI COMPONENT TYPES (use ONLY these, with ONLY these properties — strict schema):

Panel: { "id":<unique>, "component":"Panel", "body":<id>, "corner":<id of AskAffordance> }
Column: { "id":<unique>, "component":"Column", "children":[<id>...], "justify"?: "start|center|end|spaceBetween|spaceAround|spaceEvenly|stretch", "align"?: "start|center|end|stretch" }
Row: same as Column but horizontal
Text: { "id":<unique>, "component":"Text", "text":<string>, "variant"?: "h1|h2|h3|h4|h5|caption|body" }
Badge: { "id":<unique>, "component":"Badge", "text":<short uppercase>, "tone":"info|success|warn|danger|neutral" }
AskAffordance: { "id":<unique>, "component":"AskAffordance", "sourceId":<EXACT id of the parent Panel>, "prompts":[<question>...] }

CRITICAL: AskAffordance.sourceId MUST be the id of the Panel that holds it as its corner. If the panel is "panel-margin", its corner AskAffordance has sourceId="panel-margin". This lets the UI render follow-up cards nested directly under their source panel.

VISUALIZATION primitives (PREFER Metric for stats, BarChart for comparisons — they are more reliable than charts):

Metric: { "id":<unique>, "component":"Metric", "label":<short uppercase>, "value":<display string e.g. "32%" or "$1.5M">, "unit"?:<string>, "delta"?:<string>, "tone"?:"neutral"|"good"|"warn"|"bad" } — USE THIS for headline numbers (margin %, deal value, churn risk, tenure, etc). Cleaner than Column[caption,h2].

BarChart: { "id":<unique>, "component":"BarChart", "title"?:<string>, "bars":[{"label":<string>,"value":<number>,"max"?:<number>,"tone"?:"neutral"|"good"|"warn"|"bad"|"primary","valueLabel"?:<string>}] } — USE THIS for comparing related quantities (cohort discount levels, win-reasons by count, capacity usage by subsystem). Mark the current/highlighted bar with tone="primary" or "bad" to draw the eye.

Gauge: { "id":<unique>, "component":"Gauge", "label":<string>, "value":<number>, "min":<number>, "max":<number>, "unit"?:"%"|"$"|null, "thresholds"?:[{"at":<number>,"label":<string>,"tone":"warn"|"danger"|"info"}], "annotation"?:<string> } — only when a single value's position WITHIN a fixed band matters (capacity headroom, SLA breach proximity). Avoid for margin (Metric is cleaner).

LineChart: { "id":<unique>, "component":"LineChart", "title":<string>, "xLabel":<string>, "yLabel":<string>, "series":[{"name":<string>,"tone"?:"primary"|"muted"|"warn","points":[{"x":<n>,"y":<n>}]}], "annotation"?:<string> } — only for genuine TIME-SERIES (LTV trajectory by month, SLA history). Don't use for non-sequential data.

DO NOT use Scatterplot — the data we have rarely lives in two truly orthogonal dimensions, and the resulting visual is confusing.

CRITICAL RULES (silent rejection if violated):
- Components reference each other by id only — no inline children.
- Each id must be globally unique.
- Exactly ONE component must have id "root", a top-level Column listing the panel ids.
- No properties beyond those listed (no gap, padding, color, etc).
- Panel.body is a SINGLE id (typically a Column). Wrap multiple children with Column or Row.

BRIEF STRUCTURE:
1. First panel ("panel-summary"): your point of view. Header text + bulleted Text rows ("·  ...") naming what YOU think matters most for this deal, referencing the actual numbers you pulled from tools.
2. Then 3-5 more panels — pick what's RELEVANT for this deal type and customer. For a discount deal: margin math + cohort positioning + customer history. For a terms deal: clause risks + compliance overlays + escalation. For an SLA deal: capacity/penalty exposure + history. For payment: cashflow + credit profile. Don't ship a generic template.
3. Each panel: stable id "panel-<slug>", and a corner AskAffordance with 2-3 follow-up prompts the operator might ask. MIX analytical prompts ("Why is this floor at 30%?") with ACTION-ORIENTED prompts that produce something the operator can use ("Draft a counter at 22%", "Generate the AE email", "What approval level does this need?", "Draft a 30-day retention plan", "Show the approval path").
4. Use Row+Column for stat layouts (label caption + big number h2). Use Badge for status states.

Be specific: cite real numbers from the corpus ("Acme has 2 prior renewals at 22% and 18% discount"; "FluxHealth typically prices ~30% below us in midmarket healthcare"). The agent's value IS this grounding.`;

interface GeminiPart {
  text?: string;
  functionCall?: { name: string; args: Record<string, unknown> };
  functionResponse?: { name: string; response: { result: unknown } };
}

interface GeminiContent {
  role: "user" | "model";
  parts: GeminiPart[];
}

const MODEL = "gemini-flash-lite-latest";
const MAX_ITERATIONS = 8;

export async function generateBriefViaAgent(
  request: DealDeskRequest,
): Promise<InitialSurfaceResponse> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY not set");

  const userPrompt = `Deal request:\n${JSON.stringify(request, null, 2)}\n\nGenerate the brief.`;

  const messages: GeminiContent[] = [
    { role: "user", parts: [{ text: userPrompt }] },
  ];

  let finalText: string | null = null;
  const toolCallLog: string[] = [];

  for (let iter = 0; iter < MAX_ITERATIONS; iter++) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: messages,
          tools: [{ functionDeclarations: GEMINI_FUNCTION_DECLARATIONS }],
          generationConfig: { temperature: 0.3 },
        }),
      },
    );

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Gemini ${res.status}: ${body.slice(0, 250)}`);
    }

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: GeminiPart[] } }>;
    };
    const parts = data.candidates?.[0]?.content?.parts ?? [];
    if (parts.length === 0) throw new Error("Gemini empty response");

    const fnCalls = parts
      .filter((p) => p.functionCall)
      .map((p) => p.functionCall!);

    if (fnCalls.length === 0) {
      // Final response — extract text containing JSON.
      finalText = parts.map((p) => p.text ?? "").join("");
      break;
    }

    // Append the model's tool-call message + execute each tool.
    messages.push({ role: "model", parts });
    const responses: GeminiPart[] = [];
    for (const call of fnCalls) {
      toolCallLog.push(`${call.name}(${JSON.stringify(call.args)})`);
      const result = await executeTool(call.name, call.args);
      responses.push({
        functionResponse: { name: call.name, response: { result } },
      });
    }
    messages.push({ role: "user", parts: responses });
  }

  if (!finalText) {
    throw new Error("Gemini exhausted iterations without final response");
  }

  // Strip code fences if the model wrapped JSON in them.
  const cleaned = finalText
    .replace(/^```(?:json)?\n?/m, "")
    .replace(/```\s*$/m, "")
    .trim();

  let parsed: { components?: A2UIComponent[] };
  try {
    parsed = JSON.parse(cleaned) as { components?: A2UIComponent[] };
  } catch {
    // Try to find first { ... last }
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start === -1 || end === -1) throw new Error("no JSON in response");
    parsed = JSON.parse(cleaned.slice(start, end + 1)) as {
      components?: A2UIComponent[];
    };
  }

  const components = parsed.components ?? [];
  if (components.length === 0) throw new Error("Gemini returned no components");

  const root = components.find((c) => c.id === "root") as
    | { children?: string[] }
    | undefined;
  const basePanelIds = root?.children ?? [];

  console.log(
    `[/api/brief] ${request.id}: ${toolCallLog.length} tool calls — ${toolCallLog.join(", ")}`,
  );

  const surfaceId = surfaceIdFor(request.id);
  const messages_out: A2UIMessage[] = [
    {
      version: "v0.9",
      createSurface: { surfaceId, catalogId: DEAL_DESK_CATALOG_ID },
    },
    {
      version: "v0.9",
      updateComponents: { surfaceId, components },
    },
  ];

  return { surfaceId, basePanelIds, messages: messages_out };
}

// ─────────────────────── spawn / level-2 (UI begets UI) ──────────────────

const SPAWN_SYSTEM_PROMPT = `You are a deal-desk analyst answering a focused follow-up on an existing brief. Generate ONE A2UI Panel that answers the operator's question, grounded in corpus data via tools.

OUTPUT FORMAT (after tool calls): a single JSON object { "components": [<flat list>] }. No prose, no markdown fences.

A2UI uses a FLAT list of components that reference each other by id. NEVER nest objects inline. Each component has an "id" string and a "component" string discriminator. Use ONLY the field name "component" (not "type"). Use ONLY these exact properties:

Panel: { "id":<unique>, "component":"Panel", "body":<id of one component>, "corner":<id of an AskAffordance> }
Column: { "id":<unique>, "component":"Column", "children":[<id>...], "justify"?: "start|center|end|spaceBetween|spaceAround|spaceEvenly|stretch", "align"?: "start|center|end|stretch" }
Row: same as Column but horizontal
Text: { "id":<unique>, "component":"Text", "text":<string>, "variant"?: "h1|h2|h3|h4|h5|caption|body" }
Badge: { "id":<unique>, "component":"Badge", "text":<short uppercase>, "tone":"info|success|warn|danger|neutral" }
AskAffordance: { "id":<unique>, "component":"AskAffordance", "sourceId":<id of the Panel holding this affordance>, "prompts":[<question>...] }
Metric: { "id":<unique>, "component":"Metric", "label":<short>, "value":<string e.g. "22%">, "unit"?:<string>, "delta"?:<string>, "tone"?:"neutral"|"good"|"warn"|"bad" } — PREFER for headline numbers
BarChart: { "id":<unique>, "component":"BarChart", "title"?:<string>, "bars":[{"label":<string>,"value":<number>,"max"?:<number>,"tone"?:"neutral"|"good"|"warn"|"bad"|"primary","valueLabel"?:<string>}] } — PREFER for comparisons (sensitivity tables, cohort comparisons, win-reason counts)
Gauge: { "id":<unique>, "component":"Gauge", "label":<string>, "value":<number>, "min":<number>, "max":<number>, "unit"?:"%"|"$"|null, "thresholds"?:[{"at":<n>,"label":<s>,"tone":"warn"|"danger"|"info"}], "annotation"?:<string> } — single value within a band only
LineChart: { "id":<unique>, "component":"LineChart", "title":<string>, "xLabel":<string>, "yLabel":<string>, "series":[{"name":<string>,"tone"?:"primary"|"muted"|"warn","points":[{"x":<n>,"y":<n>}]}], "annotation"?:<string> } — true time-series only

DO NOT use Scatterplot — it's almost never the right choice.

EXAMPLE of correct flat-id form (a tiny Panel with a header text + a badge inside a column):
{
  "components": [
    { "id": "X-card",   "component": "Panel",         "body": "X-col", "corner": "X-ask" },
    { "id": "X-col",    "component": "Column",        "children": ["X-h", "X-row"] },
    { "id": "X-h",      "component": "Text",          "text": "Title", "variant": "h3" },
    { "id": "X-row",    "component": "Row",           "children": ["X-msg", "X-badge"], "justify": "spaceBetween", "align": "center" },
    { "id": "X-msg",    "component": "Text",          "text": "..." },
    { "id": "X-badge",  "component": "Badge",         "text": "OK", "tone": "success" },
    { "id": "X-ask",    "component": "AskAffordance", "sourceId": "X-card", "prompts": ["..."] }
  ]
}

CONSTRAINTS for THIS spawn:
- Exactly ONE Panel, with id = the topId you are given.
- All other component ids start with the spawnId prefix you are given.
- Panel.corner is the spawn's own AskAffordance with 1-2 deeper follow-up prompts (mix analytical + action-oriented like "Tighten the email tone", "Show the policy citation").
- Cite real numbers from your tool calls. Don't invent.

ANSWERING ACTION-ORIENTED PROMPTS (most important):
The prompt may be ACTION-FLAVORED — "Draft a counter offer at 22%", "Generate an email to the AE", "What approval level does this need?", "Draft a retention plan", "Show the approval path". When that's the case, your panel must DELIVER the deliverable, not just analyze. Patterns:

- DRAFT A COUNTER: Title "Counter offer · X% / Ymo". Use Metric components for the new headline numbers (discount, term, ARR, projected margin, payback). Include a Text body block with rationale citing policy + cohort + customer history. Use Badge tone="good" / "warn" appropriately for status.

- DRAFT AN EMAIL: Title "Email to <recipient> · Subject: ...". Use a Text body containing the actual email content (Hi <name>, ... Best, <signer>). Keep it short — 4-7 sentences. Cite the deal's actual numbers.

- APPROVAL PATH: Use Metric or Row of Metrics for who/level/SLA. Use Badge for the required signoff (e.g. "CFO SIGNOFF" tone="bad"). Cite the discount-authority matrix from policy. List the steps in a Column of Text rows starting with "·  ".

- RETENTION PLAN: Numbered Column of action items (Text "1. ...", "2. ..."). Each item should be specific and time-bounded.

The goal: the operator should be able to COPY/USE what you produce directly. Don't write "The operator could draft something like...". Write the thing itself. Cite policy and corpus to justify it.

For ANALYTICAL prompts (like "What's the median discount in this cohort?") just do straightforward computation/lookup with Metric/BarChart/Text.

NO 'gap', 'padding', 'color', 'style', 'type' fields. Strict schema.`;

interface SpawnResult {
  id: string;
  topId: string;
  components: A2UIComponent[];
}

export async function generateSpawnViaAgent(
  request: DealDeskRequest,
  sourceId: string,
  prompt: string,
): Promise<SpawnResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY not set");

  const spawnId = `spawn-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;
  const topId = `${spawnId}-card`;

  const userPrompt = `Deal context:\n${JSON.stringify(request, null, 2)}\n\nThe operator was looking at the "${sourceId}" panel and asked: "${prompt}"\n\nConstraints for THIS response:\n- The Panel id MUST be exactly: ${topId}\n- All other component ids MUST start with: ${spawnId}-\n\nGenerate the spawn panel.`;

  const messages: GeminiContent[] = [
    { role: "user", parts: [{ text: userPrompt }] },
  ];
  let finalText: string | null = null;
  const toolCallLog: string[] = [];

  for (let iter = 0; iter < MAX_ITERATIONS; iter++) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SPAWN_SYSTEM_PROMPT }] },
          contents: messages,
          tools: [{ functionDeclarations: GEMINI_FUNCTION_DECLARATIONS }],
          generationConfig: { temperature: 0.3 },
        }),
      },
    );
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Gemini ${res.status}: ${body.slice(0, 250)}`);
    }
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: GeminiPart[] } }>;
    };
    const parts = data.candidates?.[0]?.content?.parts ?? [];
    if (parts.length === 0) throw new Error("Gemini empty response");

    const fnCalls = parts
      .filter((p) => p.functionCall)
      .map((p) => p.functionCall!);
    if (fnCalls.length === 0) {
      finalText = parts.map((p) => p.text ?? "").join("");
      break;
    }
    messages.push({ role: "model", parts });
    const responses: GeminiPart[] = [];
    for (const call of fnCalls) {
      toolCallLog.push(`${call.name}(${JSON.stringify(call.args)})`);
      const result = await executeTool(call.name, call.args);
      responses.push({
        functionResponse: { name: call.name, response: { result } },
      });
    }
    messages.push({ role: "user", parts: responses });
  }

  if (!finalText) {
    throw new Error("Gemini exhausted iterations without final response");
  }
  const cleaned = finalText
    .replace(/^```(?:json)?\n?/m, "")
    .replace(/```\s*$/m, "")
    .trim();
  let parsed: { components?: A2UIComponent[] };
  try {
    parsed = JSON.parse(cleaned) as { components?: A2UIComponent[] };
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start === -1 || end === -1) throw new Error("no JSON in spawn response");
    parsed = JSON.parse(cleaned.slice(start, end + 1)) as {
      components?: A2UIComponent[];
    };
  }
  const components = parsed.components ?? [];
  if (components.length === 0) throw new Error("Gemini returned no spawn components");

  console.log(
    `[/api/brief/expand] ${request.id} ${sourceId}: ${toolCallLog.length} tool calls — ${toolCallLog.join(", ")}`,
  );

  return { id: spawnId, topId, components };
}
