import { NextResponse } from "next/server";

import {
  addDynamicDeal,
  listDynamicDeals,
} from "@/lib/deal-desk/dynamic-store";
import type {
  DealDeskRequest,
  ExceptionType,
  Industry,
  Urgency,
} from "@/lib/deal-desk/types";

export const runtime = "nodejs";

const VALID_INDUSTRIES: Industry[] = [
  "healthcare",
  "defense",
  "financial",
  "midmarket",
  "government",
  "education",
];
const VALID_TYPES: ExceptionType[] = ["discount", "terms", "payment", "sla"];
const VALID_URGENCIES: Urgency[] = ["low", "mid", "high"];

export async function GET() {
  return NextResponse.json({ deals: listDynamicDeals() });
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;

  const customer =
    typeof body.customer === "string" && body.customer.trim()
      ? body.customer.trim()
      : null;
  const industry = VALID_INDUSTRIES.includes(body.industry as Industry)
    ? (body.industry as Industry)
    : null;
  const type = VALID_TYPES.includes(body.type as ExceptionType)
    ? (body.type as ExceptionType)
    : null;
  const dealValue =
    typeof body.dealValue === "number" && body.dealValue > 0
      ? Math.round(body.dealValue)
      : null;
  const summary =
    typeof body.summary === "string" && body.summary.trim()
      ? body.summary.trim()
      : null;

  if (!customer || !industry || !type || !dealValue || !summary) {
    return NextResponse.json(
      {
        error: "Missing required fields: customer, industry, type, dealValue, summary",
      },
      { status: 400 },
    );
  }

  const termMonths =
    typeof body.termMonths === "number" && body.termMonths > 0
      ? Math.round(body.termMonths)
      : 18;
  const urgency = VALID_URGENCIES.includes(body.urgency as Urgency)
    ? (body.urgency as Urgency)
    : "mid";
  const submittedBy =
    typeof body.submittedBy === "string" && body.submittedBy.trim()
      ? body.submittedBy.trim()
      : "ae@helios.com";

  const id = `req-custom-${Date.now().toString(36)}`;
  const deal: DealDeskRequest = {
    id,
    customer,
    industry,
    type,
    dealValue,
    termMonths,
    urgency,
    status: "pending",
    submittedBy,
    submittedAgo: "just now",
    summary,
    submission:
      typeof body.submission === "object" && body.submission !== null
        ? (body.submission as Record<string, unknown>)
        : {},
  };
  addDynamicDeal(deal);
  return NextResponse.json({ deal });
}
