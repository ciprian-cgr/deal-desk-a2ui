/**
 * Agent tool registry — bridges Gemini function calls to the on-disk
 * corpus (data/*.json|md). Used by `agent.ts` to give the brief
 * generator real, citation-able grounding in the deal desk's policies,
 * customer history, cohort data, etc.
 */

import { promises as fs } from "node:fs";
import path from "node:path";

const DATA_DIR = path.resolve(process.cwd(), "../../data");

// In-memory cache (the dev server lives long enough that a fresh file
// read on every brief is wasteful).
const cache = new Map<string, unknown>();

async function readJson<T>(filename: string): Promise<T> {
  if (cache.has(filename)) return cache.get(filename) as T;
  const raw = await fs.readFile(path.join(DATA_DIR, filename), "utf8");
  const parsed = JSON.parse(raw) as T;
  cache.set(filename, parsed);
  return parsed;
}

async function readText(filename: string): Promise<string> {
  const key = `text:${filename}`;
  if (cache.has(key)) return cache.get(key) as string;
  const raw = await fs.readFile(path.join(DATA_DIR, filename), "utf8");
  cache.set(key, raw);
  return raw;
}

// ───────────────────────────── tool implementations ────────────────────────

interface CohortDeal {
  dealId: string;
  customerId: string;
  customerName: string;
  industry: string;
  arrUsd: number;
  discountPct: number;
  termMonths: number;
  marginPct: number;
  closedAt: string;
  summary: string;
  competitorRunnerUp: string | null;
}

interface CustomerRecord {
  customerId: string;
  name: string;
  industry: string;
  sizeBand: string;
  currentArrUsd: number;
  customerSinceMonths: number;
  relationshipHealth: string;
  creditRating: string;
  priorContracts?: Array<Record<string, unknown>>;
  churnRiskAnnual?: number;
  notableHistory?: string | null;
}

async function lookup_customer(args: { customer_name: string }) {
  const customers = await readJson<CustomerRecord[]>("customers.json");
  const needle = args.customer_name.toLowerCase();
  const match =
    customers.find((c) => c.name.toLowerCase() === needle) ??
    customers.find((c) => c.name.toLowerCase().includes(needle)) ??
    customers.find((c) => c.customerId.toLowerCase().includes(needle));
  return match ?? { error: `no customer found for "${args.customer_name}"` };
}

async function lookup_cohort(args: {
  industry: string;
  max_results?: number;
  size_band?: string;
}) {
  const all = await readJson<CohortDeal[]>("cohort.json");
  const filtered = all.filter(
    (d) => d.industry.toLowerCase() === args.industry.toLowerCase(),
  );
  const limit = args.max_results ?? 10;
  return filtered.slice(0, limit);
}

async function lookup_competitive_intel(args: { industry: string }) {
  const intel = await readJson<Record<string, unknown>>(
    "competitive_intel.json",
  );
  const key = args.industry.toLowerCase();
  return intel[key] ?? { error: `no competitive intel for ${args.industry}` };
}

async function lookup_industry_overlay(args: { industry: string }) {
  const overlays = await readJson<Record<string, unknown>>(
    "industry_overlays.json",
  );
  const key = args.industry.toLowerCase();
  return overlays[key] ?? { error: `no overlay for ${args.industry}` };
}

async function read_pricing_policy() {
  const text = await readText("pricing_policy.md");
  return { content: text };
}

const TOOL_IMPL: Record<string, (args: any) => Promise<unknown>> = {
  lookup_customer,
  lookup_cohort,
  lookup_competitive_intel,
  lookup_industry_overlay,
  read_pricing_policy,
};

export async function executeTool(
  name: string,
  args: Record<string, unknown>,
): Promise<unknown> {
  const fn = TOOL_IMPL[name];
  if (!fn) return { error: `unknown tool: ${name}` };
  try {
    return await fn(args);
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

// ───────────────────────────── Gemini function declarations ────────────────

export const GEMINI_FUNCTION_DECLARATIONS = [
  {
    name: "lookup_customer",
    description:
      "Look up a customer's full record: industry, size band, ARR, tenure, credit rating, churn risk, prior contracts. Use this to ground the brief in the customer's actual history.",
    parameters: {
      type: "object",
      properties: {
        customer_name: {
          type: "string",
          description: "The customer's display name (e.g. 'Acme Hospital').",
        },
      },
      required: ["customer_name"],
    },
  },
  {
    name: "lookup_cohort",
    description:
      "Return up to N closed deals from the cohort matching an industry. Use this to position the current deal against comparable past deals (discount levels, margins, competitor runners-up).",
    parameters: {
      type: "object",
      properties: {
        industry: {
          type: "string",
          description:
            "One of: healthcare, defense, financial, midmarket, government, education.",
        },
        max_results: {
          type: "integer",
          description: "Default 10. Cap at 15.",
        },
      },
      required: ["industry"],
    },
  },
  {
    name: "lookup_competitive_intel",
    description:
      "Get the competitive landscape for an industry: primary competitors, their typical pricing tactics, our recent wins/losses against them, and common objections.",
    parameters: {
      type: "object",
      properties: {
        industry: { type: "string" },
      },
      required: ["industry"],
    },
  },
  {
    name: "lookup_industry_overlay",
    description:
      "Get the compliance overlay (frameworks, key requirements, our posture) for an industry. E.g. HIPAA for healthcare, CMMC+ITAR for defense.",
    parameters: {
      type: "object",
      properties: {
        industry: { type: "string" },
      },
      required: ["industry"],
    },
  },
  {
    name: "read_pricing_policy",
    description:
      "Return the full Helios pricing policy markdown — list pricing tiers, industry multipliers, discount authority matrix, floor margins, custom-terms rules.",
    parameters: { type: "object", properties: {} },
  },
];
