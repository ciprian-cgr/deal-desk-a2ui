"use client";

import { useState } from "react";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type {
  DealDeskRequest,
  ExceptionType,
  Industry,
  Urgency,
} from "@/lib/deal-desk/types";

const INDUSTRIES: { value: Industry; label: string }[] = [
  { value: "healthcare", label: "Healthcare" },
  { value: "defense", label: "Defense" },
  { value: "financial", label: "Financial services" },
  { value: "midmarket", label: "Mid-market" },
  { value: "government", label: "Government" },
  { value: "education", label: "Education" },
];

const TYPES: { value: ExceptionType; label: string; hint: string }[] = [
  { value: "discount", label: "Discount", hint: "non-standard price reduction" },
  { value: "terms", label: "Custom terms", hint: "indemnification / IP / liability redlines" },
  { value: "payment", label: "Payment plan", hint: "deferred / non-standard schedule" },
  { value: "sla", label: "Custom SLA", hint: "above-standard uptime/penalty" },
];

const URGENCIES: { value: Urgency; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "mid", label: "Mid" },
  { value: "high", label: "High" },
];

const TERM_OPTIONS = [12, 18, 24, 36];

function formatMoney(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000)}k`;
  return `$${n}`;
}

export function NewDealDialog({
  onCreated,
}: {
  onCreated: (deal: DealDeskRequest) => void;
}) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [customer, setCustomer] = useState("");
  const [industry, setIndustry] = useState<Industry>("healthcare");
  const [type, setType] = useState<ExceptionType>("discount");
  const [dealValue, setDealValue] = useState(500_000);
  const [termMonths, setTermMonths] = useState(18);
  const [urgency, setUrgency] = useState<Urgency>("mid");
  const [summary, setSummary] = useState("");

  const reset = () => {
    setCustomer("");
    setIndustry("healthcare");
    setType("discount");
    setDealValue(500_000);
    setTermMonths(18);
    setUrgency("mid");
    setSummary("");
  };

  const submit = async () => {
    if (!customer.trim() || !summary.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/deals", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          customer,
          industry,
          type,
          dealValue,
          termMonths,
          urgency,
          summary,
          submittedBy: "you@helios.com",
        }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { deal: DealDeskRequest };
      onCreated(data.deal);
      setOpen(false);
      reset();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 text-xs font-medium rounded-lg border border-foreground/20 bg-foreground text-background hover:bg-foreground/90 px-3 py-1.5 transition-colors"
        >
          <span className="text-base leading-none">+</span> New deal
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Submit a new deal-desk exception</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-5 mt-2">
          {/* Customer */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Customer
            </label>
            <input
              type="text"
              value={customer}
              onChange={(e) => setCustomer(e.target.value)}
              placeholder="e.g. Apex Capital, Lakeside Memorial Hospital"
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              autoFocus
            />
          </div>

          {/* Industry */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Industry
            </label>
            <div className="grid grid-cols-3 gap-2">
              {INDUSTRIES.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setIndustry(opt.value)}
                  className={cn(
                    "text-xs rounded-lg border px-3 py-2 transition-colors text-left",
                    industry === opt.value
                      ? "bg-foreground text-background border-foreground"
                      : "bg-background hover:bg-muted border-border",
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Type */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Exception type
            </label>
            <div className="grid grid-cols-2 gap-2">
              {TYPES.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setType(opt.value)}
                  className={cn(
                    "text-left rounded-lg border px-3 py-2 transition-colors",
                    type === opt.value
                      ? "bg-foreground text-background border-foreground"
                      : "bg-background hover:bg-muted border-border",
                  )}
                >
                  <div className="text-sm font-medium">{opt.label}</div>
                  <div
                    className={cn(
                      "text-[11px] mt-0.5",
                      type === opt.value
                        ? "text-background/70"
                        : "text-muted-foreground",
                    )}
                  >
                    {opt.hint}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Deal value */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between">
              <label className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Deal value (annual)
              </label>
              <span className="text-base font-bold tabular-nums">
                {formatMoney(dealValue)}
              </span>
            </div>
            <input
              type="range"
              min={50_000}
              max={5_000_000}
              step={25_000}
              value={dealValue}
              onChange={(e) => setDealValue(Number(e.target.value))}
              className="w-full"
            />
          </div>

          {/* Term */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Term
            </label>
            <div className="grid grid-cols-4 gap-2">
              {TERM_OPTIONS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setTermMonths(m)}
                  className={cn(
                    "text-sm rounded-lg border px-3 py-2 transition-colors",
                    termMonths === m
                      ? "bg-foreground text-background border-foreground"
                      : "bg-background hover:bg-muted border-border",
                  )}
                >
                  {m}mo
                </button>
              ))}
            </div>
          </div>

          {/* Urgency */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Urgency
            </label>
            <div className="grid grid-cols-3 gap-2">
              {URGENCIES.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setUrgency(opt.value)}
                  className={cn(
                    "text-sm rounded-lg border px-3 py-2 transition-colors",
                    urgency === opt.value
                      ? "bg-foreground text-background border-foreground"
                      : "bg-background hover:bg-muted border-border",
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Summary */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              What's the ask?
            </label>
            <textarea
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="e.g. 30% discount on $400k 24mo to match competitor; CISO threatening to switch"
              rows={3}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-y"
            />
          </div>

          {/* Submit */}
          <div className="flex items-center justify-end gap-3 mt-1">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-sm rounded-lg border border-border bg-background hover:bg-muted px-4 py-2 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={submit}
              disabled={submitting || !customer.trim() || !summary.trim()}
              className="text-sm font-medium rounded-lg bg-foreground text-background hover:bg-foreground/90 px-4 py-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? "Submitting…" : "Submit & open brief"}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
