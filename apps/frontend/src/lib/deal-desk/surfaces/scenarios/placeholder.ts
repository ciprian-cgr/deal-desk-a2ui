/**
 * Placeholder surface for any request that doesn't yet have a bespoke
 * scenario module. Renders a stub so the brief screen isn't broken; the
 * real per-request panels arrive when we hand-tune them or when Phase 2
 * wires the agent.
 */

import { DEAL_DESK_CATALOG_ID } from "@/lib/deal-desk/catalog-id";
import type { DealDeskRequest } from "@/lib/deal-desk/types";

import { buildMessages, makeBuilder } from "../builder";
import {
  surfaceIdFor,
  type InitialSurfaceResponse,
  type ScenarioModule,
  type SpawnFragment,
} from "../types";

const PLACEHOLDER_PANEL_IDS = ["panel-stub"] as const;

function buildInitial(request: DealDeskRequest): InitialSurfaceResponse {
  const surfaceId = surfaceIdFor(request.id);
  const messages = buildMessages(surfaceId, DEAL_DESK_CATALOG_ID, (b) => {
    b.panel(
      {
        body: b.column(
          [
            b.text(`${request.customer} — ${request.summary}`, {
              variant: "h3",
            }),
            b.row(
              [
                b.text(`${request.industry}`),
                b.text("·"),
                b.text(`${request.type}`),
                b.text("·"),
                b.text(`$${request.dealValue.toLocaleString()}`),
              ],
              { gap: 6, align: "center" },
            ),
            b.text(
              "Bespoke brief panels for this scenario haven't been authored yet. In Phase 2 the agent will read this request + the corpus and generate the relevant panels live.",
              { variant: "body" },
            ),
            b.badge("PLACEHOLDER · scenario A (Acme) is the working demo", "neutral"),
          ],
          { gap: 12 },
        ),
        corner: b.affordance("stub", [
          "What would the agent surface for this deal?",
          "Generate a draft brief now",
        ]),
      },
      { id: "panel-stub" },
    );

    return b.column([...PLACEHOLDER_PANEL_IDS], { id: "root", gap: 12 });
  });

  return {
    surfaceId,
    basePanelIds: [...PLACEHOLDER_PANEL_IDS],
    messages,
  };
}

function buildSpawn(
  _request: DealDeskRequest,
  sourceId: string,
  prompt: string,
): SpawnFragment {
  const spawnId = `spawn-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 6)}`;
  const b = makeBuilder(`${spawnId}-`);
  const topId = b.panel(
    {
      body: b.column(
        [
          b.text("AI response (placeholder scenario)", { variant: "h3" }),
          b.text(`Heard from ${sourceId}: "${prompt}"`, { variant: "caption" }),
          b.text(
            "This scenario hasn't been hand-tuned yet; Phase 2's agent will answer this from the corpus.",
          ),
        ],
        { gap: 8 },
      ),
      corner: b.affordance(`${spawnId}-card`, ["Tell me more"]),
    },
    { id: `${spawnId}-card` },
  );

  return { id: spawnId, topId, components: b.components };
}

export const placeholderScenario: ScenarioModule = {
  buildInitial,
  buildSpawn,
};
