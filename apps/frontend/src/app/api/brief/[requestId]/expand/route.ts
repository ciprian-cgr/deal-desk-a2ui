import { NextResponse } from "next/server";

import { findRequest } from "@/lib/deal-desk/mock";
import { getDynamicDeal } from "@/lib/deal-desk/dynamic-store";
import { getScenario } from "@/lib/deal-desk/surfaces/dispatch";
import { generateSpawnViaAgent } from "@/lib/deal-desk/agent";

export const runtime = "nodejs";
export const maxDuration = 60;

interface ExpandBody {
  sourceId?: unknown;
  prompt?: unknown;
}

export async function POST(
  req: Request,
  ctx: { params: Promise<{ requestId: string }> },
) {
  const { requestId } = await ctx.params;
  const request = findRequest(requestId) ?? getDynamicDeal(requestId);
  if (!request) {
    return NextResponse.json({ error: "request not found" }, { status: 404 });
  }
  const body = (await req.json().catch(() => ({}))) as ExpandBody;
  const sourceId =
    typeof body.sourceId === "string" ? body.sourceId : undefined;
  const prompt = typeof body.prompt === "string" ? body.prompt : undefined;
  if (!sourceId || !prompt) {
    return NextResponse.json(
      { error: "missing sourceId or prompt" },
      { status: 400 },
    );
  }

  // UI begets UI: every ✨ click goes through the agent, which uses
  // tools to ground its answer. Falls back to the curated/canned
  // scenario.buildSpawn if the agent fails — keeps the demo robust.
  try {
    const fragment = await generateSpawnViaAgent(request, sourceId, prompt);
    return NextResponse.json({ fragment });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[/api/brief/expand] agent failed, falling back:", msg);
    const fragment = getScenario(request).buildSpawn(
      request,
      sourceId,
      prompt,
    );
    return NextResponse.json({ fragment, __agentError: msg });
  }
}
