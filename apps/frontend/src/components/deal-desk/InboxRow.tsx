"use client";

import type { DealDeskRequest, Status } from "@/lib/deal-desk/types";
import { cn } from "@/lib/utils";

const TYPE_LABEL: Record<DealDeskRequest["type"], string> = {
  discount: "Discount",
  terms: "Custom terms",
  payment: "Payment plan",
  sla: "Custom SLA",
};

const INDUSTRY_LABEL: Record<DealDeskRequest["industry"], string> = {
  healthcare: "Healthcare",
  defense: "Defense",
  financial: "Financial services",
  midmarket: "Mid-market",
  government: "Government",
  education: "Education",
};

const URGENCY_STYLES: Record<DealDeskRequest["urgency"], string> = {
  low: "bg-emerald-50 text-emerald-700 border-emerald-200",
  mid: "bg-amber-50 text-amber-700 border-amber-200",
  high: "bg-rose-50 text-rose-700 border-rose-200",
};

const STATUS_STYLES: Record<Status, string> = {
  pending: "bg-muted text-muted-foreground border-border",
  in_review: "bg-blue-50 text-blue-700 border-blue-200",
  approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  counter: "bg-amber-50 text-amber-700 border-amber-200",
  rejected: "bg-rose-50 text-rose-700 border-rose-200",
};

const STATUS_LABEL: Record<Status, string> = {
  pending: "Pending",
  in_review: "In review",
  approved: "Approved",
  counter: "Counter",
  rejected: "Rejected",
};

function formatMoney(n: number) {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000)}k`;
  return `$${n}`;
}

export function InboxRow({
  request,
  status,
  onOpen,
}: {
  request: DealDeskRequest;
  status?: Status;
  onOpen: (id: string) => void;
}) {
  const effectiveStatus = status ?? request.status;
  return (
    <button
      type="button"
      onClick={() => onOpen(request.id)}
      className="w-full text-left rounded-xl border border-border bg-card hover:bg-card/80 hover:border-border/60 transition-colors px-4 py-3"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-medium text-foreground truncate">
              {request.customer}
            </span>
            <span className="text-xs text-muted-foreground">·</span>
            <span className="text-xs text-muted-foreground truncate">
              {INDUSTRY_LABEL[request.industry]}
            </span>
          </div>
          <div className="text-sm text-muted-foreground">
            {formatMoney(request.dealValue)} · {TYPE_LABEL[request.type]}
            {request.termMonths ? ` · ${request.termMonths}mo` : ""}
          </div>
          <div className="text-xs text-muted-foreground mt-1 truncate">
            {request.summary}
          </div>
        </div>
        <div className="flex flex-col items-end gap-1.5 shrink-0">
          <span
            className={cn(
              "text-[10px] uppercase tracking-wide font-medium border rounded-full px-2 py-0.5",
              STATUS_STYLES[effectiveStatus],
            )}
          >
            {STATUS_LABEL[effectiveStatus]}
          </span>
          <span
            className={cn(
              "text-[10px] uppercase tracking-wide font-medium border rounded-full px-2 py-0.5",
              URGENCY_STYLES[request.urgency],
            )}
          >
            {request.urgency}
          </span>
          <span className="text-[11px] text-muted-foreground">
            {request.submittedAgo} · {request.submittedBy}
          </span>
        </div>
      </div>
    </button>
  );
}
