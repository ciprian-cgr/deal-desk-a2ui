"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  A2UIProvider,
  A2UIRenderer,
  useA2UI,
  type A2UIClientEventMessage,
} from "@copilotkit/a2ui-renderer";

import { dealDeskCatalog } from "./a2ui/catalog";
import {
  AskContext,
  SpawnContext,
  type AskHandler,
  type SpawnTree,
} from "./a2ui/ask-context";
import { useRequestState } from "@/hooks/use-request-state";
import { cn } from "@/lib/utils";
import type {
  DealDeskRequest,
  DecisionKind,
  ExpandedCard,
} from "@/lib/deal-desk/types";
import type {
  InitialSurfaceResponse,
  SpawnFragment,
} from "@/lib/deal-desk/surfaces/types";

const TYPE_LABEL: Record<DealDeskRequest["type"], string> = {
  discount: "Discount",
  terms: "Custom terms",
  payment: "Payment plan",
  sla: "Custom SLA",
};

const STATUS_LABEL: Record<string, string> = {
  pending: "Pending",
  in_review: "In review",
  approved: "Approved",
  counter: "Counter",
  rejected: "Rejected",
};

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-muted text-muted-foreground border-border",
  in_review: "bg-blue-50 text-blue-700 border-blue-200",
  approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  counter: "bg-amber-50 text-amber-700 border-amber-200",
  rejected: "bg-rose-50 text-rose-700 border-rose-200",
};

const DECISION_LABEL: Record<DecisionKind, string> = {
  approve: "Approve",
  counter: "Counter",
  reject: "Reject",
};

const STATUS_FOR_DECISION: Record<DecisionKind, "approved" | "counter" | "rejected"> = {
  approve: "approved",
  counter: "counter",
  reject: "rejected",
};

function formatMoney(n: number) {
  if (n >= 1_000_000)
    return `$${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000)}k`;
  return `$${n}`;
}

interface SpawnPayload {
  components: Array<Record<string, unknown>>;
  topId: string;
}

function buildSpawnTree(expandedCards: ExpandedCard[]): SpawnTree {
  const bySource: Record<string, string[]> = {};
  const spawnIds = new Set<string>();
  for (const c of expandedCards) {
    const payload = c.payload as SpawnPayload | undefined;
    const topId = payload?.topId;
    if (!topId) continue;
    spawnIds.add(topId);
    const list = (bySource[c.sourceId] ??= []);
    list.push(topId);
  }
  return { bySource, spawnIds };
}

export function BriefShell({
  request,
  onBack,
}: {
  request: DealDeskRequest;
  onBack: () => void;
}) {
  const { state, save, saving } = useRequestState(request.id);

  const stateRef = useRef(state);
  stateRef.current = state;
  const saveRef = useRef(save);
  saveRef.current = save;

  // ✨ click handler — direct path via React Context (skips A2UIProvider's
  // dispatch which doesn't reliably propagate through Radix Popover).
  const ask = useCallback<AskHandler>(
    async (sourceId, prompt) => {
      if (!sourceId || !prompt) return;
      try {
        const res = await fetch(`/api/brief/${request.id}/expand`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ sourceId, prompt }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as { fragment: SpawnFragment };
        const newCard: ExpandedCard = {
          id: data.fragment.id,
          sourceId,
          prompt,
          payload: {
            components: data.fragment.components,
            topId: data.fragment.topId,
          } satisfies SpawnPayload,
          createdAt: new Date().toISOString(),
        };
        const prevCards = stateRef.current?.expandedCards ?? [];
        saveRef.current(
          { expandedCards: [...prevCards, newCard] },
          { immediate: true },
        );
      } catch {
        // Swallow — user can retry.
      }
    },
    [request.id],
  );

  const status = state?.status ?? "pending";
  const notes = state?.notes ?? "";
  const decision = state?.decision ?? null;

  const decide = (kind: DecisionKind) => {
    save(
      {
        status: STATUS_FOR_DECISION[kind],
        decision: { kind, decidedAt: new Date().toISOString() },
      },
      { immediate: true },
    );
  };

  const markInReview = () => {
    if (status === "pending") {
      save({ status: "in_review" }, { immediate: true });
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          ← Inbox
        </button>
        <span className="text-xs text-muted-foreground">/</span>
        <span className="text-xs text-muted-foreground">
          {TYPE_LABEL[request.type]}
        </span>
        <span
          className={cn(
            "ml-auto text-[10px] uppercase tracking-wide font-medium border rounded-full px-2 py-0.5",
            STATUS_STYLES[status],
          )}
        >
          {STATUS_LABEL[status] ?? status}
        </span>
        {saving ? (
          <span className="text-[10px] text-muted-foreground font-mono">
            saving…
          </span>
        ) : null}
      </div>

      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-baseline justify-between gap-4 mb-1">
          <h2 className="text-lg font-semibold">
            {request.customer} — {request.summary}
          </h2>
          <span className="text-sm text-muted-foreground">
            {formatMoney(request.dealValue)}
          </span>
        </div>
        <div className="text-xs text-muted-foreground">
          Submitted by {request.submittedBy} · {request.submittedAgo}
        </div>
      </div>

      <AskContext.Provider value={ask}>
        <SpawnContext.Provider value={buildSpawnTree(state?.expandedCards ?? [])}>
          <A2UIProvider catalog={dealDeskCatalog}>
            <BriefSurface
              requestId={request.id}
              expandedCards={state?.expandedCards ?? []}
            />
          </A2UIProvider>
        </SpawnContext.Provider>
      </AskContext.Provider>

      <div className="rounded-xl border border-border bg-card p-4">
        <label
          htmlFor={`notes-${request.id}`}
          className="block text-xs font-medium text-muted-foreground mb-2"
        >
          Operator notes
        </label>
        <textarea
          id={`notes-${request.id}`}
          value={notes}
          onChange={(e) => save({ notes: e.target.value })}
          onFocus={markInReview}
          placeholder="Comments, escalation context, things to revisit…"
          rows={4}
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring resize-y"
        />
      </div>

      <div className="rounded-xl border border-border bg-card p-4 flex flex-wrap items-center gap-3">
        <span className="text-xs font-medium text-muted-foreground mr-2">
          Decision:
        </span>
        {(["approve", "counter", "reject"] as DecisionKind[]).map((k) => {
          const isCurrent = decision?.kind === k;
          return (
            <button
              key={k}
              type="button"
              onClick={() => decide(k)}
              className={cn(
                "text-sm rounded-lg border px-3 py-1.5 transition-colors",
                isCurrent
                  ? k === "approve"
                    ? "bg-emerald-600 text-white border-emerald-600"
                    : k === "counter"
                      ? "bg-amber-500 text-white border-amber-500"
                      : "bg-rose-600 text-white border-rose-600"
                  : "bg-background hover:bg-muted border-border",
              )}
            >
              {DECISION_LABEL[k]}
            </button>
          );
        })}
        {decision ? (
          <span className="text-[11px] text-muted-foreground ml-auto">
            decided {new Date(decision.decidedAt).toLocaleString()}
          </span>
        ) : null}
      </div>
    </div>
  );
}

function BriefSurface({
  requestId,
  expandedCards,
}: {
  requestId: string;
  expandedCards: ExpandedCard[];
}) {
  const { processMessages } = useA2UI();
  const [briefData, setBriefData] = useState<InitialSurfaceResponse | null>(
    null,
  );
  const sentInitialRef = useRef(false);
  const sentSpawnIdsRef = useRef<Set<string>>(new Set());

  // Reset and fetch when the request changes.
  useEffect(() => {
    sentInitialRef.current = false;
    sentSpawnIdsRef.current = new Set();
    setBriefData(null);

    let cancelled = false;
    fetch(`/api/brief/${requestId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: InitialSurfaceResponse | null) => {
        if (cancelled || !data) return;
        setBriefData(data);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [requestId]);

  // Push initial messages once briefData arrives.
  useEffect(() => {
    if (!briefData || sentInitialRef.current) return;
    sentInitialRef.current = true;
    processMessages(
      briefData.messages as unknown as Array<Record<string, unknown>>,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [briefData]);

  // Replay/append spawns whenever state's expandedCards changes (and
  // only after the initial surface has been pushed).
  useEffect(() => {
    if (!briefData || !sentInitialRef.current) return;

    const newSpawns = expandedCards.filter(
      (c) => !sentSpawnIdsRef.current.has(c.id),
    );
    if (newSpawns.length === 0) return;

    const allTopIds = expandedCards
      .map((c) => (c.payload as SpawnPayload | undefined)?.topId)
      .filter((id): id is string => Boolean(id));
    const newComponents = newSpawns.flatMap(
      (c) =>
        ((c.payload as SpawnPayload | undefined)?.components ?? []) as Array<
          Record<string, unknown>
        >,
    );

    processMessages([
      {
        version: "v0.9",
        updateComponents: {
          surfaceId: briefData.surfaceId,
          components: [
            ...newComponents,
            {
              id: "root",
              component: "Column",
              children: [...briefData.basePanelIds, ...allTopIds],
            },
          ],
        },
      },
    ]);

    newSpawns.forEach((c) => sentSpawnIdsRef.current.add(c.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expandedCards, briefData]);

  if (!briefData) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-card/40 p-12 text-center">
        <p className="text-sm text-muted-foreground">Loading brief…</p>
      </div>
    );
  }

  return <A2UIRenderer surfaceId={briefData.surfaceId} className="w-full" />;
}
