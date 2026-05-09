import { NextResponse } from "next/server";

import {
  patchRequestState,
  readRequestState,
} from "@/lib/deal-desk/state-server";
import type { RequestState } from "@/lib/deal-desk/types";

export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params) {
  const { id } = await params;
  const state = await readRequestState(id);
  return NextResponse.json(state);
}

export async function PATCH(req: Request, { params }: Params) {
  const { id } = await params;
  const patch = (await req.json()) as Partial<
    Omit<RequestState, "updatedAt">
  >;
  const updated = await patchRequestState(id, patch);
  return NextResponse.json(updated);
}
