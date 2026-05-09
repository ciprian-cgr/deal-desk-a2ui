export type ExceptionType = "discount" | "terms" | "payment" | "sla";

export type Industry =
  | "healthcare"
  | "defense"
  | "financial"
  | "midmarket"
  | "government"
  | "education";

export type Urgency = "low" | "mid" | "high";

export type Status =
  | "pending"
  | "in_review"
  | "approved"
  | "counter"
  | "rejected";

export interface DealDeskRequest {
  id: string;
  customer: string;
  industry: Industry;
  type: ExceptionType;
  dealValue: number;
  termMonths?: number;
  urgency: Urgency;
  status: Status;
  submittedBy: string;
  submittedAgo: string;
  summary: string;
  submission: Record<string, unknown>;
}

export type CanvasView =
  | { kind: "inbox" }
  | { kind: "brief"; requestId: string };

export type DecisionKind = "approve" | "counter" | "reject";

export interface Decision {
  kind: DecisionKind;
  conditions?: string;
  rationale?: string;
  decidedAt: string;
}

export interface ExpandedCard {
  id: string;
  sourceId: string;
  prompt: string;
  payload: unknown;
  createdAt: string;
}

export interface RequestState {
  status: Status;
  notes: string;
  decision: Decision | null;
  expandedCards: ExpandedCard[];
  updatedAt: string;
}

export type DealDeskState = Record<string, RequestState>;

export const emptyRequestState = (): RequestState => ({
  status: "pending",
  notes: "",
  decision: null,
  expandedCards: [],
  updatedAt: new Date().toISOString(),
});
