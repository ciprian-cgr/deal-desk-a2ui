import { NextResponse } from "next/server";

import { findRequest } from "@/lib/deal-desk/mock";
import { getDynamicDeal } from "@/lib/deal-desk/dynamic-store";
import { getScenario } from "@/lib/deal-desk/surfaces/dispatch";
import { generateBriefViaAgent } from "@/lib/deal-desk/agent";

export const runtime = "nodejs";
// Agent calls can take up to ~15s; let the route stream rather than time out.
export const maxDuration = 60;

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ requestId: string }> },
) {
  const { requestId } = await ctx.params;
  const request = findRequest(requestId) ?? getDynamicDeal(requestId);
  if (!request) {
    return NextResponse.json({ error: "request not found" }, { status: 404 });
  }

  // req-acme is curated (safety net for the demo). Everything else —
  // including dynamic deals from the "+ New deal" form — goes through
  // the live agent. If the agent fails, fall back to the placeholder.
  if (requestId === "req-acme") {
    return NextResponse.json(getScenario(request).buildInitial(request));
  }

  try {
    const result = await generateBriefViaAgent(request);
    return NextResponse.json(result);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[/api/brief] agent failed, falling back:", msg);
    const fallback = getScenario(request).buildInitial(request);
    return NextResponse.json({
      ...fallback,
      __agentError: msg,
      __keyPresent: Boolean(process.env.GEMINI_API_KEY),
    });
  }
}
