/**
 * Shared types for surface generation. The frontend's API routes own
 * surface generation; the React side is a dumb subscriber that just
 * pushes messages through `processMessages`.
 *
 * Each scenario module exports an object matching `ScenarioModule`.
 * `dispatch.ts` maps a request → scenario.
 */

import type { DealDeskRequest } from "@/lib/deal-desk/types";
import type { A2UIComponent, A2UIMessage } from "./builder";

export interface InitialSurfaceResponse {
  surfaceId: string;
  basePanelIds: string[];
  messages: A2UIMessage[];
}

export interface SpawnFragment {
  id: string;
  topId: string;
  components: A2UIComponent[];
}

export interface ScenarioModule {
  buildInitial: (request: DealDeskRequest) => InitialSurfaceResponse;
  buildSpawn: (
    request: DealDeskRequest,
    sourceId: string,
    prompt: string,
  ) => SpawnFragment;
}

export function surfaceIdFor(requestId: string): string {
  return `brief-${requestId}`;
}
