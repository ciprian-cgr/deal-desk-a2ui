import type { DealDeskRequest } from "./types";

export const MOCK_REQUESTS: DealDeskRequest[] = [
  {
    id: "req-acme",
    customer: "Acme Hospital",
    industry: "healthcare",
    type: "discount",
    dealValue: 200_000,
    termMonths: 18,
    urgency: "mid",
    status: "pending",
    submittedBy: "R. Chen",
    submittedAgo: "2h ago",
    summary: "35% discount request on $200k, 18mo term",
    submission: {
      requestedDiscountPct: 35,
      listPrice: 200_000,
      justification:
        "Competitive deal vs Snowflake; customer cited budget constraints post Q3 reorg.",
      seats: 120,
      usageCommitTB: 50,
    },
  },
  {
    id: "req-northrop",
    customer: "Northrop subsidiary",
    industry: "defense",
    type: "terms",
    dealValue: 1_500_000,
    termMonths: 36,
    urgency: "high",
    status: "pending",
    submittedBy: "M. Patel",
    submittedAgo: "4h ago",
    summary: "Custom indemnification + IP redlines on $1.5M",
    submission: {
      redlinedClauses: ["7.2 Indemnification", "9.1 IP Ownership", "11.4 Liability Cap"],
      cmmcLevel: 2,
      itarApplicable: true,
    },
  },
  {
    id: "req-apex",
    customer: "Apex Trading",
    industry: "financial",
    type: "sla",
    dealValue: 2_000_000,
    termMonths: 24,
    urgency: "high",
    status: "pending",
    submittedBy: "S. Kim",
    submittedAgo: "1d ago",
    summary: "Custom 99.999% SLA on $2M",
    submission: {
      requestedUptimePct: 99.999,
      requestedResponseMs: 50,
      latencySensitive: true,
    },
  },
  {
    id: "req-riverside",
    customer: "Riverside Retail",
    industry: "midmarket",
    type: "payment",
    dealValue: 300_000,
    termMonths: 12,
    urgency: "low",
    status: "pending",
    submittedBy: "J. Doe",
    submittedAgo: "1d ago",
    summary: "36-month deferred payment on $300k",
    submission: {
      deferralMonths: 36,
      monthlyAmount: 8_333,
      creditScore: 720,
    },
  },
];

export function findRequest(id: string): DealDeskRequest | undefined {
  return MOCK_REQUESTS.find((r) => r.id === id);
}
