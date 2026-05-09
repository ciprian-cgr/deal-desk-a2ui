import type { DealDeskRequest } from "@/lib/deal-desk/types";

import { acmeScenario } from "./scenarios/acme";
import { placeholderScenario } from "./scenarios/placeholder";
import type { ScenarioModule } from "./types";

/**
 * Maps a request to its scenario module. Phase 1 hand-tunes per request
 * id. Phase 2 the agent decides what panels matter — this dispatch
 * collapses to a single agent-driven module.
 */
export function getScenario(request: DealDeskRequest): ScenarioModule {
  switch (request.id) {
    case "req-acme":
      return acmeScenario;
    default:
      return placeholderScenario;
  }
}
