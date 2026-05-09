"use client";

import { useEffect, useState } from "react";

import { MOCK_REQUESTS, findRequest } from "@/lib/deal-desk/mock";
import type {
  CanvasView,
  DealDeskRequest,
  DealDeskState,
} from "@/lib/deal-desk/types";
import { InboxRow } from "@/components/deal-desk/InboxRow";
import { BriefShell } from "@/components/deal-desk/BriefShell";
import { NewDealDialog } from "@/components/deal-desk/NewDealDialog";

function ClientOnly({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return <>{children}</>;
}

function DealDeskInner() {
  const [view, setView] = useState<CanvasView>({ kind: "inbox" });
  const [persistedState, setPersistedState] = useState<DealDeskState>({});
  const [dynamicDeals, setDynamicDeals] = useState<DealDeskRequest[]>([]);

  // Refetch the inbox-level state whenever we return to the inbox so a
  // decision made inside a brief is visible on the row immediately. Also
  // refresh the dynamic-deals list (in case someone hits POST /api/deals
  // from elsewhere).
  useEffect(() => {
    if (view.kind !== "inbox") return;
    let cancelled = false;
    fetch("/api/deal-desk/state")
      .then((r) => r.json())
      .then((data: DealDeskState) => {
        if (!cancelled) setPersistedState(data ?? {});
      })
      .catch(() => undefined);
    fetch("/api/deals")
      .then((r) => r.json())
      .then((data: { deals?: DealDeskRequest[] }) => {
        if (!cancelled) setDynamicDeals(data.deals ?? []);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [view.kind]);

  const open = (id: string) => setView({ kind: "brief", requestId: id });
  const back = () => setView({ kind: "inbox" });

  const onDealCreated = (deal: DealDeskRequest) => {
    setDynamicDeals((prev) => [deal, ...prev]);
    open(deal.id);
  };

  // The inbox is dynamic deals (newest first) followed by the seed mocks.
  const allRequests: DealDeskRequest[] = [...dynamicDeals, ...MOCK_REQUESTS];
  const openRequest =
    view.kind === "brief"
      ? allRequests.find((r) => r.id === view.requestId) ??
        findRequest(view.requestId)
      : undefined;

  return (
    <main className="flex h-screen flex-col gap-5 overflow-y-auto bg-background px-6 py-6">
      <header className="flex items-center justify-between gap-4 max-w-6xl w-full mx-auto">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Helios Deal Desk
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {view.kind === "inbox"
              ? `${allRequests.length} pending request${allRequests.length === 1 ? "" : "s"}`
              : "Decision brief"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {view.kind === "inbox" ? (
            <NewDealDialog onCreated={onDealCreated} />
          ) : null}
          <span className="text-xs text-muted-foreground font-mono">
            approver@helios.com
          </span>
        </div>
      </header>

      {view.kind === "inbox" ? (
        <section className="flex flex-col gap-2 max-w-3xl w-full mx-auto">
          {allRequests.map((r) => (
            <InboxRow
              key={r.id}
              request={r}
              status={persistedState[r.id]?.status}
              onOpen={open}
            />
          ))}
        </section>
      ) : openRequest ? (
        <section className="max-w-6xl w-full mx-auto">
          <BriefShell request={openRequest} onBack={back} />
        </section>
      ) : (
        <section className="max-w-3xl w-full mx-auto">
          <button
            type="button"
            onClick={back}
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            ← Inbox
          </button>
          <p className="text-sm text-muted-foreground mt-4">
            Request not found.
          </p>
        </section>
      )}
    </main>
  );
}

export default function Page() {
  return (
    <ClientOnly>
      <DealDeskInner />
    </ClientOnly>
  );
}
