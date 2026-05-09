/**
 * Bespoke surface for req-acme — Acme Hospital, healthcare, 35% discount.
 *
 * The panel selection is curated for THIS deal's specifics: margin floor
 * breach + FluxHealth's $150k offer + BAA scope + at-risk relationship +
 * 3yr customer with 2 prior renewals at lower discount. This is what the
 * agent will (in Phase 2) decide on its own from the request + corpus.
 *
 * Phase 1 stand-in: hardcoded JSON returned by the BFF route.
 */

import { DEAL_DESK_CATALOG_ID } from "@/lib/deal-desk/catalog-id";
import type { DealDeskRequest } from "@/lib/deal-desk/types";

import {
  buildMessages,
  makeBuilder,
  type A2UIComponent,
} from "../builder";
import {
  surfaceIdFor,
  type InitialSurfaceResponse,
  type ScenarioModule,
  type SpawnFragment,
} from "../types";

const ACME_PANEL_IDS = [
  "panel-summary",
  "panel-margin",
  "panel-competitive",
  "panel-cohort",
  "panel-compliance",
  "panel-relationship",
] as const;

function buildInitial(request: DealDeskRequest): InitialSurfaceResponse {
  const surfaceId = surfaceIdFor(request.id);
  const messages = buildMessages(surfaceId, DEAL_DESK_CATALOG_ID, (b) => {
    // ── Agent's POV header ─────────────────────────────────────────────
    b.panel(
      {
        body: b.column(
          [
            b.text("Here's what I think matters for this deal", {
              variant: "h3",
            }),
            b.column(
              [
                b.text(
                  "·  Margin would dip to 32% — below the 30% floor's 5pp buffer.",
                ),
                b.text("·  FluxHealth quoted $150k; AE flags HIGH leverage."),
                b.text(
                  "·  Acme is healthcare → BAA required; we already cover this.",
                ),
                b.text(
                  "·  Relationship is at-risk after Q3 outage; churn risk 12%/yr.",
                ),
                b.text(
                  "·  Two prior renewals closed at 22% and 18% — 35% would be a step-change.",
                ),
              ],
              { gap: 4 },
            ),
          ],
          { gap: 8 },
        ),
      },
      { id: "panel-summary" },
    );

    // ── Margin floor breach ────────────────────────────────────────────
    b.panel(
      {
        body: b.column(
          [
            b.text("Margin floor breach", { variant: "h3" }),
            b.row(
              [
                b.column(
                  [b.text("LIST", { variant: "caption" }), b.text("49%", { variant: "h2" })],
                  { gap: 2 },
                ),
                b.text("→", { variant: "h2" }),
                b.column(
                  [
                    b.text("PROPOSED", { variant: "caption" }),
                    b.text("32%", { variant: "h2" }),
                  ],
                  { gap: 2 },
                ),
                b.column(
                  [
                    b.text("FLOOR", { variant: "caption" }),
                    b.text("30%", { variant: "h2" }),
                  ],
                  { gap: 2 },
                ),
              ],
              { gap: 24, align: "center" },
            ),
            b.row(
              [
                b.text("Below the floor + 5pp buffer."),
                b.badge("BREACHES BUFFER", "warn"),
              ],
              { justify: "spaceBetween", align: "center" },
            ),
          ],
          { gap: 12 },
        ),
        corner: b.affordance("panel-margin", [
          "What discount preserves 60% margin?",
          "Draft a counter offer at 22% discount",
          "What approval level does 35% require?",
        ]),
      },
      { id: "panel-margin" },
    );

    // ── Competitive: FluxHealth ────────────────────────────────────────
    b.panel(
      {
        body: b.column(
          [
            b.text("Competitive — FluxHealth at $150k", { variant: "h3" }),
            b.row(
              [
                b.column(
                  [
                    b.text("FLUXHEALTH", { variant: "caption" }),
                    b.text("$150k", { variant: "h2" }),
                  ],
                  { gap: 2 },
                ),
                b.column(
                  [
                    b.text("OUR PROPOSED", { variant: "caption" }),
                    b.text("$200k", { variant: "h2" }),
                  ],
                  { gap: 2 },
                ),
                b.column(
                  [
                    b.text("DELTA", { variant: "caption" }),
                    b.text("$50k", { variant: "h2" }),
                  ],
                  { gap: 2 },
                ),
              ],
              { gap: 24, align: "center" },
            ),
            b.text(
              'AE notes: "CISO will switch by EOQ unless we match. BAA depth is the only blocker."',
              { variant: "caption" },
            ),
            b.badge("LEVERAGE: HIGH", "danger"),
          ],
          { gap: 12 },
        ),
        corner: b.affordance("panel-competitive", [
          "Why did we win FluxHealth-competing deals?",
          "Draft an email to the AE explaining a counter strategy",
          "Show recent losses to FluxHealth",
        ]),
      },
      { id: "panel-competitive" },
    );

    // ── Healthcare midmarket cohort ────────────────────────────────────
    b.panel(
      {
        body: b.column(
          [
            b.text("Healthcare midmarket cohort", { variant: "h3" }),
            b.text(
              "Acme would be the deepest discount in a 12-deal cohort by 4pp.",
            ),
            b.column(
              [
                b.row(
                  [b.text("Mercy Health Partners"), b.text("28% · 24mo")],
                  { justify: "spaceBetween" },
                ),
                b.row(
                  [b.text("St Elias Med"), b.text("22% · 18mo")],
                  { justify: "spaceBetween" },
                ),
                b.row(
                  [b.text("Atlas Pediatric"), b.text("31% · 12mo")],
                  { justify: "spaceBetween" },
                ),
                b.row(
                  [b.text("North Shore Health"), b.text("25% · 18mo")],
                  { justify: "spaceBetween" },
                ),
                b.row(
                  [
                    b.text("Acme (proposed)"),
                    b.row(
                      [b.text("35% · 18mo"), b.badge("DEEPEST", "danger")],
                      { gap: 8, align: "center" },
                    ),
                  ],
                  { justify: "spaceBetween", align: "center" },
                ),
              ],
              { gap: 6 },
            ),
          ],
          { gap: 12 },
        ),
        corner: b.affordance("panel-cohort", [
          "Tell me about the closest 3 deals",
          "Draft a counter referencing the cohort precedent",
          "What's the median discount in this cohort?",
        ]),
      },
      { id: "panel-cohort" },
    );

    // ── Compliance: HIPAA + BAA ────────────────────────────────────────
    b.panel(
      {
        body: b.row(
          [
            b.column(
              [
                b.text("Compliance overlay", { variant: "h3" }),
                b.text(
                  "HIPAA + HITECH · BAA required · multi-region already covered",
                  { variant: "caption" },
                ),
              ],
              { gap: 4 },
            ),
            b.column(
              [b.badge("HIPAA · IN SCOPE", "info"), b.badge("HITECH", "info")],
              { gap: 4, align: "end" },
            ),
          ],
          { justify: "spaceBetween", align: "start" },
        ),
        corner: b.affordance("panel-compliance", [
          "What does HIPAA require for our BAA?",
          "Has our HIPAA posture changed since last review?",
        ]),
      },
      { id: "panel-compliance" },
    );

    // ── Customer history: at-risk relationship ─────────────────────────
    b.panel(
      {
        body: b.column(
          [
            b.text("Customer history — at risk", { variant: "h3" }),
            b.row(
              [
                b.column(
                  [
                    b.text("TENURE", { variant: "caption" }),
                    b.text("3 yrs", { variant: "h2" }),
                  ],
                  { gap: 2 },
                ),
                b.column(
                  [
                    b.text("HEALTH", { variant: "caption" }),
                    b.badge("AT RISK", "danger"),
                  ],
                  { gap: 4 },
                ),
                b.column(
                  [
                    b.text("CHURN /yr", { variant: "caption" }),
                    b.text("12%", { variant: "h2" }),
                  ],
                  { gap: 2 },
                ),
                b.column(
                  [
                    b.text("CREDIT", { variant: "caption" }),
                    b.text("B", { variant: "h2" }),
                  ],
                  { gap: 2 },
                ),
              ],
              { gap: 24, align: "start" },
            ),
            b.text(
              "Prior renewals: 2024 at 22% · 2023 at 18%. Q3 2025 SEV-1 outage flagged in escalation notes.",
              { variant: "caption" },
            ),
          ],
          { gap: 12 },
        ),
        corner: b.affordance("panel-relationship", [
          "Show the full contract history",
          "Draft a retention plan for the next 30 days",
          "Is the at-risk flag from signals or anecdotal?",
        ]),
      },
      { id: "panel-relationship" },
    );

    return b.column([...ACME_PANEL_IDS], { id: "root", gap: 12 });
  });

  return {
    surfaceId,
    basePanelIds: [...ACME_PANEL_IDS],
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

  let topId: string;

  const isSensitivity =
    sourceId === "margin" && /60%|preserve|sensitivity/i.test(prompt);
  const isClosestThree =
    sourceId === "cohort" && /closest 3|closest three/i.test(prompt);
  const isFluxWins =
    sourceId === "competitive" && /win|won/i.test(prompt);

  if (isSensitivity) {
    topId = b.panel(
      {
        body: b.column(
          [
            b.text("Sensitivity — discount → margin", { variant: "h3" }),
            b.text("A 22% discount preserves 60% margin.", { variant: "h2" }),
            b.column(
              [
                b.row(
                  [
                    b.text("Discount"),
                    b.text("Margin"),
                    b.text("/mo"),
                    b.text("Status"),
                  ],
                  { justify: "spaceBetween" },
                ),
                b.row(
                  [
                    b.text("10%"),
                    b.text("44%"),
                    b.text("$14.7k"),
                    b.badge("OK", "success"),
                  ],
                  { justify: "spaceBetween", align: "center" },
                ),
                b.row(
                  [
                    b.text("20%"),
                    b.text("39%"),
                    b.text("$13.0k"),
                    b.badge("OK", "success"),
                  ],
                  { justify: "spaceBetween", align: "center" },
                ),
                b.row(
                  [
                    b.text("22%"),
                    b.text("38%"),
                    b.text("$12.6k"),
                    b.badge("TARGET", "info"),
                  ],
                  { justify: "spaceBetween", align: "center" },
                ),
                b.row(
                  [
                    b.text("30%"),
                    b.text("34%"),
                    b.text("$11.4k"),
                    b.badge("OK", "success"),
                  ],
                  { justify: "spaceBetween", align: "center" },
                ),
                b.row(
                  [
                    b.text("35%"),
                    b.text("32%"),
                    b.text("$10.6k"),
                    b.badge("BUFFER", "warn"),
                  ],
                  { justify: "spaceBetween", align: "center" },
                ),
              ],
              { gap: 4 },
            ),
            b.text(`asked from ${sourceId} · "${prompt}"`, {
              variant: "caption",
            }),
          ],
          { gap: 8 },
        ),
        corner: b.affordance(`${spawnId}-card`, [
          "Apply 22% as my counter",
          "Compare to closest 3 actual margins",
          "What if we extend term to 24mo?",
        ]),
      },
      { id: `${spawnId}-card` },
    );
  } else if (isClosestThree) {
    topId = b.panel(
      {
        body: b.column(
          [
            b.text("Closest 3 healthcare deals", { variant: "h3" }),
            b.column(
              [
                b.row(
                  [
                    b.column(
                      [
                        b.text("Mercy Health Partners", { variant: "h3" }),
                        b.text("28% · 24mo · Jun 2024", { variant: "caption" }),
                      ],
                      { gap: 2 },
                    ),
                    b.badge("margin 41%", "success"),
                  ],
                  { justify: "spaceBetween", align: "center" },
                ),
                b.text(
                  "Renewed under HIPAA BAA refresh; price held with longer term.",
                  { variant: "caption" },
                ),
              ],
              { gap: 4 },
            ),
            b.column(
              [
                b.row(
                  [
                    b.column(
                      [
                        b.text("St Elias Med", { variant: "h3" }),
                        b.text("22% · 18mo · Sep 2024", { variant: "caption" }),
                      ],
                      { gap: 2 },
                    ),
                    b.badge("margin 38%", "success"),
                  ],
                  { justify: "spaceBetween", align: "center" },
                ),
                b.text(
                  "Won against FluxHealth on multi-region; modest discount on standard term.",
                  { variant: "caption" },
                ),
              ],
              { gap: 4 },
            ),
            b.column(
              [
                b.row(
                  [
                    b.column(
                      [
                        b.text("Atlas Pediatric", { variant: "h3" }),
                        b.text("31% · 12mo · Feb 2025", { variant: "caption" }),
                      ],
                      { gap: 2 },
                    ),
                    b.badge("margin 33%", "warn"),
                  ],
                  { justify: "spaceBetween", align: "center" },
                ),
                b.text(
                  "Floor exception approved; flagged for finance review post-close.",
                  { variant: "caption" },
                ),
              ],
              { gap: 4 },
            ),
            b.text(`asked from ${sourceId} · "${prompt}"`, {
              variant: "caption",
            }),
          ],
          { gap: 12 },
        ),
        corner: b.affordance(`${spawnId}-card`, [
          "Show full history for these customers",
          "Why was Atlas Pediatric's discount higher than policy?",
        ]),
      },
      { id: `${spawnId}-card` },
    );
  } else if (isFluxWins) {
    topId = b.panel(
      {
        body: b.column(
          [
            b.text("Where we beat FluxHealth (last 12mo)", { variant: "h3" }),
            b.column(
              [
                b.row(
                  [b.text("Multi-region BAA depth"), b.text("4 deals")],
                  { justify: "spaceBetween" },
                ),
                b.row(
                  [b.text("Audit trail / SOC2 maturity"), b.text("3 deals")],
                  { justify: "spaceBetween" },
                ),
                b.row(
                  [b.text("Existing platform integration"), b.text("2 deals")],
                  { justify: "spaceBetween" },
                ),
                b.row(
                  [b.text("Price match"), b.text("1 deal")],
                  { justify: "spaceBetween" },
                ),
              ],
              { gap: 6 },
            ),
            b.text(
              "Pattern: when we held price, we won on BAA depth + audit; price-match was rare and only used once.",
              { variant: "caption" },
            ),
            b.text(`asked from ${sourceId} · "${prompt}"`, {
              variant: "caption",
            }),
          ],
          { gap: 8 },
        ),
        corner: b.affordance(`${spawnId}-card`, [
          "Show the BAA depth comparison vs FluxHealth",
          "Pull the deal where we matched on price",
        ]),
      },
      { id: `${spawnId}-card` },
    );
  } else {
    topId = b.panel(
      {
        body: b.column(
          [
            b.text("AI response (canned)", { variant: "h3" }),
            b.text(`Heard from ${sourceId}: "${prompt}"`, {
              variant: "caption",
            }),
            b.text(
              "Phase 1 placeholder — Phase 2 will replace this with an agent-generated answer drawn from the cohort, pricing policy, and competitive intel files.",
            ),
          ],
          { gap: 8 },
        ),
        corner: b.affordance(`${spawnId}-card`, [
          "Tell me more",
          "Show the underlying data",
        ]),
      },
      { id: `${spawnId}-card` },
    );
  }

  // The builder accumulates all components. Cast for the response shape.
  return {
    id: spawnId,
    topId,
    components: b.components as A2UIComponent[],
  };
}

export const acmeScenario: ScenarioModule = {
  buildInitial,
  buildSpawn,
};
