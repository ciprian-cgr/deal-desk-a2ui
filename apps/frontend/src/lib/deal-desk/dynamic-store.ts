/**
 * In-memory store for dynamically-created deals (the "+ New deal" flow).
 * Lives in the Next.js server process — resets on dev restart, which is
 * fine for the demo. Shared between the POST /api/deals creator and
 * /api/brief/[id] which has to find the new deal when the agent generates
 * its brief.
 *
 * Server-only — do NOT import from client components.
 */

import type { DealDeskRequest } from "./types";

const globalForStore = globalThis as unknown as {
  __helios_dynamic_deals?: Map<string, DealDeskRequest>;
};

const store: Map<string, DealDeskRequest> =
  globalForStore.__helios_dynamic_deals ??
  (globalForStore.__helios_dynamic_deals = new Map());

export function addDynamicDeal(deal: DealDeskRequest): void {
  store.set(deal.id, deal);
}

export function getDynamicDeal(id: string): DealDeskRequest | undefined {
  return store.get(id);
}

export function listDynamicDeals(): DealDeskRequest[] {
  return Array.from(store.values()).sort((a, b) =>
    b.id.localeCompare(a.id),
  );
}
