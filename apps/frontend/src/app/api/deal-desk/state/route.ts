import { NextResponse } from "next/server";

import { readState } from "@/lib/deal-desk/state-server";

export const runtime = "nodejs";

export async function GET() {
  const state = await readState();
  return NextResponse.json(state);
}
