"use client";

import * as React from "react";
import { z } from "zod";
import {
  createCatalog,
  type CatalogDefinitions,
  type CatalogRenderers,
} from "@copilotkit/a2ui-renderer";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { useAsk, useSpawnTree } from "./ask-context";

function RootGridColumn({
  ids,
  children,
}: {
  ids: string[];
  children: (id: string) => React.ReactNode;
}) {
  const tree = useSpawnTree();
  // Top-level slots: panels not in the spawn set (so spawns don't render
  // twice — once nested, once flat).
  const baseIds = ids.filter((id) => !tree.spawnIds.has(id));

  return (
    <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(360px,1fr))]">
      {baseIds.map((id) => {
        const fullSpan = id === "panel-summary" ? "[grid-column:1/-1]" : "";
        const nested = tree.bySource[id] ?? [];
        return (
          <div key={id} className={cn("min-w-0 flex flex-col gap-3", fullSpan)}>
            {children(id)}
            {nested.length > 0 ? (
              <div className="flex flex-col gap-2 pl-4 border-l-2 border-border/60 ml-3">
                <div className="text-[10px] uppercase tracking-[0.08em] text-muted-foreground/80 -ml-3 pl-3">
                  follow-ups · {nested.length}
                </div>
                {nested.map((spawnId) => (
                  <div
                    key={spawnId}
                    className="rounded-r-lg overflow-hidden -ml-px"
                  >
                    {children(spawnId)}
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function AskAffordanceTrigger(props: {
  sourceId: string;
  prompts: string[];
}) {
  const ask = useAsk();
  const [open, setOpen] = React.useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center justify-center h-7 w-7 rounded-md text-base hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
          aria-label="Ask AI about this"
          title="Ask AI"
        >
          ✨
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={4} className="w-72 p-1.5">
        <div className="text-[10px] uppercase tracking-wide text-muted-foreground px-2 py-1.5">
          Ask about this
        </div>
        <div className="flex flex-col">
          {props.prompts.map((p, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                setOpen(false);
                ask(props.sourceId, p);
              }}
              className="text-left text-sm rounded px-2 py-1.5 hover:bg-muted transition-colors"
            >
              {p}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export { DEAL_DESK_CATALOG_ID } from "@/lib/deal-desk/catalog-id";
import { DEAL_DESK_CATALOG_ID } from "@/lib/deal-desk/catalog-id";

export const dealDeskDefinitions = {
  Gauge: {
    description:
      "Linear gauge showing a value within a range, with optional threshold markers (e.g., floor margin). Use when one number's position within a band matters.",
    props: z.object({
      label: z.string(),
      value: z.number(),
      min: z.number(),
      max: z.number(),
      unit: z.string().optional(),
      thresholds: z
        .array(
          z.object({
            at: z.number(),
            label: z.string(),
            tone: z.enum(["warn", "danger", "info"]),
          }),
        )
        .optional(),
      annotation: z.string().optional(),
    }),
  },
  Scatterplot: {
    description:
      "2D scatterplot of comparable points. Mark exactly one point with isCurrent=true to highlight it.",
    props: z.object({
      title: z.string(),
      xLabel: z.string(),
      yLabel: z.string(),
      points: z.array(
        z.object({
          x: z.number(),
          y: z.number(),
          label: z.string(),
          isCurrent: z.boolean().optional(),
        }),
      ),
    }),
  },
  LineChart: {
    description:
      "Line chart with one or more named series. Use for trajectories over time (LTV, SLA history, cashflow).",
    props: z.object({
      title: z.string(),
      xLabel: z.string(),
      yLabel: z.string(),
      series: z.array(
        z.object({
          name: z.string(),
          tone: z.enum(["primary", "muted", "warn"]).optional(),
          points: z.array(z.object({ x: z.number(), y: z.number() })),
        }),
      ),
      annotation: z.string().optional(),
    }),
  },
  Badge: {
    description:
      "Inline status chip with a tone. Use for compliance, risk levels, decision states.",
    props: z.object({
      text: z.string(),
      tone: z.enum(["info", "success", "warn", "danger", "neutral"]),
    }),
  },
  AskAffordance: {
    description:
      "Sparkle ✨ button. On click, opens a popover offering curated prompts. Selecting a prompt dispatches an 'ask' action with sourceComponentId + the prompt text. The host appends new components inline below the source.",
    props: z.object({
      sourceId: z.string(),
      prompts: z.array(z.string()).min(1),
    }),
  },
  Panel: {
    description:
      "Themed card-shaped container for a brief panel. The 'body' is the main content (typically a Column). The optional 'corner' slot is positioned at the upper-right (typically an AskAffordance ✨ button). Use this for top-level panels in a brief instead of basic Card.",
    props: z.object({
      body: z.string().describe("ComponentId of the panel body"),
      corner: z
        .string()
        .optional()
        .describe("ComponentId of the corner widget (e.g., AskAffordance)"),
    }),
  },
  Row: {
    description:
      "Horizontal layout. Override of basic Row that respects Tailwind spacing.",
    props: z.object({
      children: z.array(z.string()),
      justify: z
        .enum([
          "start",
          "center",
          "end",
          "spaceBetween",
          "spaceAround",
          "spaceEvenly",
          "stretch",
        ])
        .optional(),
      align: z.enum(["start", "center", "end", "stretch"]).optional(),
    }),
  },
  Column: {
    description:
      "Vertical layout. Override of basic Column that respects Tailwind spacing.",
    props: z.object({
      children: z.array(z.string()),
      justify: z
        .enum([
          "start",
          "center",
          "end",
          "spaceBetween",
          "spaceAround",
          "spaceEvenly",
          "stretch",
        ])
        .optional(),
      align: z.enum(["start", "center", "end", "stretch"]).optional(),
    }),
  },
  Text: {
    description:
      "Text with variant-aware typography. Override of basic Text.",
    props: z.object({
      text: z.string(),
      variant: z
        .enum(["h1", "h2", "h3", "h4", "h5", "caption", "body"])
        .optional(),
    }),
  },
  Metric: {
    description:
      "Clean stat card: a label + big value + optional unit + optional delta. Use for headline numbers like 'Margin: 32% (-17pp)' or 'Deal value: $1.5M'. Prefer this over Column[caption,h2] for stat-style content.",
    props: z.object({
      label: z.string().describe("Short uppercase-ish label (e.g. 'MARGIN')"),
      value: z.string().describe("Display value (e.g. '32%' or '$1.5M')"),
      unit: z
        .string()
        .optional()
        .describe("Optional unit (e.g. 'mo', 'yrs')"),
      delta: z
        .string()
        .optional()
        .describe("Optional delta text (e.g. '-17pp vs floor')"),
      tone: z
        .enum(["neutral", "good", "warn", "bad"])
        .optional()
        .describe("Color of the delta and value accent"),
    }),
  },
  BarChart: {
    description:
      "Horizontal proportional bars — rows of {label, value, optional max}. Use for comparing related quantities (cohort discounts, margins, win counts by reason). The max defaults to the highest value across bars. Tone colors the bar.",
    props: z.object({
      title: z.string().optional(),
      bars: z.array(
        z.object({
          label: z.string(),
          value: z.number(),
          max: z.number().optional(),
          tone: z.enum(["neutral", "good", "warn", "bad", "primary"]).optional(),
          valueLabel: z
            .string()
            .optional()
            .describe(
              "Optional formatted text shown on the right (e.g. '35%' or '$200k'). Defaults to value as-is.",
            ),
        }),
      ),
    }),
  },
} satisfies CatalogDefinitions;

const JUSTIFY_CLASS: Record<string, string> = {
  start: "justify-start",
  center: "justify-center",
  end: "justify-end",
  spaceBetween: "justify-between",
  spaceAround: "justify-around",
  spaceEvenly: "justify-evenly",
  stretch: "justify-stretch",
};
const ALIGN_CLASS: Record<string, string> = {
  start: "items-start",
  center: "items-center",
  end: "items-end",
  stretch: "items-stretch",
};
const TEXT_VARIANT_CLASS: Record<string, string> = {
  h1: "text-4xl font-bold tracking-tight text-foreground",
  h2: "text-3xl font-bold tracking-tight text-foreground tabular-nums leading-none",
  h3: "text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground",
  h4: "text-base font-semibold text-foreground",
  h5: "text-sm font-medium text-foreground",
  caption: "text-[11px] text-muted-foreground",
  body: "text-sm text-foreground/90 leading-relaxed",
};

const TONE_BADGE: Record<string, string> = {
  info: "bg-blue-50 text-blue-700 border-blue-200",
  success: "bg-emerald-50 text-emerald-700 border-emerald-200",
  warn: "bg-amber-50 text-amber-700 border-amber-200",
  danger: "bg-rose-50 text-rose-700 border-rose-200",
  neutral: "bg-muted text-muted-foreground border-border",
};

const dealDeskRenderers: CatalogRenderers<typeof dealDeskDefinitions> = {
  Gauge: ({ props }) => {
    const range = props.max - props.min || 1;
    const pct = Math.min(100, Math.max(0, ((props.value - props.min) / range) * 100));
    return (
      <div className="flex flex-col gap-1.5 w-full">
        <div className="flex items-baseline justify-between">
          <span className="text-xs font-medium text-muted-foreground">
            {props.label}
          </span>
          <span className="text-sm font-mono tabular-nums text-foreground">
            {props.unit === "%"
              ? `${(props.value * 100).toFixed(0)}%`
              : props.unit === "$"
                ? `$${props.value.toLocaleString()}`
                : props.value.toFixed(2)}
          </span>
        </div>
        <div className="relative h-2 rounded-full bg-muted overflow-hidden">
          <div
            className="absolute inset-y-0 left-0 bg-foreground/80 transition-all"
            style={{ width: `${pct}%` }}
          />
          {props.thresholds?.map((t, i) => {
            const tx = ((t.at - props.min) / range) * 100;
            const toneCls =
              t.tone === "danger"
                ? "bg-rose-500"
                : t.tone === "warn"
                  ? "bg-amber-500"
                  : "bg-blue-500";
            return (
              <div
                key={i}
                className={cn("absolute top-0 bottom-0 w-0.5", toneCls)}
                style={{ left: `${tx}%` }}
                title={t.label}
              />
            );
          })}
        </div>
        {props.annotation ? (
          <span className="text-xs text-muted-foreground">
            {props.annotation}
          </span>
        ) : null}
      </div>
    );
  },

  Scatterplot: ({ props }) => {
    const W = 320;
    const H = 140;
    const P = 18;
    const xs = props.points.map((p) => p.x);
    const ys = props.points.map((p) => p.y);
    const xMin = Math.min(...xs);
    const xMax = Math.max(...xs) || 1;
    const yMin = Math.min(...ys);
    const yMax = Math.max(...ys) || 1;
    const xR = xMax - xMin || 1;
    const yR = yMax - yMin || 1;
    return (
      <div className="w-full">
        <div className="text-xs font-medium text-muted-foreground mb-1">
          {props.title}
        </div>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-32 rounded-md border border-border bg-muted/30"
          preserveAspectRatio="none"
        >
          {props.points.map((p, i) => {
            const cx = P + ((p.x - xMin) / xR) * (W - 2 * P);
            const cy = H - P - ((p.y - yMin) / yR) * (H - 2 * P);
            return (
              <g key={i}>
                <circle
                  cx={cx}
                  cy={cy}
                  r={p.isCurrent ? 5 : 3}
                  className={
                    p.isCurrent
                      ? "fill-rose-500 stroke-rose-700"
                      : "fill-foreground/40"
                  }
                  strokeWidth={p.isCurrent ? 1.5 : 0}
                >
                  <title>{p.label}</title>
                </circle>
              </g>
            );
          })}
        </svg>
        <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
          <span>{props.xLabel}</span>
          <span>{props.yLabel}</span>
        </div>
      </div>
    );
  },

  LineChart: ({ props }) => {
    const W = 320;
    const H = 100;
    const P = 12;
    const allPts = props.series.flatMap((s) => s.points);
    if (allPts.length === 0) return null;
    const xs = allPts.map((p) => p.x);
    const ys = allPts.map((p) => p.y);
    const xMin = Math.min(...xs);
    const xMax = Math.max(...xs);
    const yMin = Math.min(...ys);
    const yMax = Math.max(...ys);
    const xR = xMax - xMin || 1;
    const yR = yMax - yMin || 1;
    const proj = (x: number, y: number) =>
      `${P + ((x - xMin) / xR) * (W - 2 * P)},${H - P - ((y - yMin) / yR) * (H - 2 * P)}`;
    return (
      <div className="w-full">
        <div className="text-xs font-medium text-muted-foreground mb-1">
          {props.title}
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-24" preserveAspectRatio="none">
          {props.series.map((s, si) => (
            <polyline
              key={si}
              points={s.points.map((p) => proj(p.x, p.y)).join(" ")}
              fill="none"
              strokeWidth={2}
              className={
                s.tone === "warn"
                  ? "stroke-amber-500"
                  : s.tone === "muted"
                    ? "stroke-muted-foreground"
                    : "stroke-foreground"
              }
              strokeDasharray={s.tone === "muted" ? "4 3" : undefined}
            />
          ))}
        </svg>
        <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
          <span>{props.xLabel}</span>
          <span>{props.yLabel}</span>
        </div>
        {props.annotation ? (
          <div className="text-[11px] text-muted-foreground mt-0.5">
            {props.annotation}
          </div>
        ) : null}
      </div>
    );
  },

  Badge: ({ props }) => (
    <span
      className={cn(
        "inline-flex items-center text-[10px] uppercase tracking-wide font-medium border rounded-full px-2 py-0.5 w-fit",
        TONE_BADGE[props.tone],
      )}
    >
      {props.text}
    </span>
  ),

  Panel: ({ props, children }) => (
    <div
      className={cn(
        "group relative rounded-2xl border border-border bg-card p-5 shadow-sm transition-all duration-200",
        "hover:shadow-md hover:border-foreground/20 hover:-translate-y-0.5",
        "h-full flex flex-col",
      )}
    >
      {props.corner ? (
        <div className="absolute top-3 right-3 z-10">
          {children(props.corner)}
        </div>
      ) : null}
      <div className="pr-10 flex-1">{children(props.body)}</div>
    </div>
  ),

  Row: ({ props, children }) => (
    <div
      className={cn(
        "flex flex-row gap-4 flex-wrap",
        props.justify ? JUSTIFY_CLASS[props.justify] : "",
        props.align ? ALIGN_CLASS[props.align] : "items-start",
      )}
    >
      {props.children.map((id) => (
        <div key={id} className="min-w-0">
          {children(id)}
        </div>
      ))}
    </div>
  ),

  Column: ({ props, children }) => {
    // Heuristic: the brief's root Column has children that are all Panels
    // (ids starting with "panel-" or ending with "-card" for spawns). Render
    // as an auto-fit grid + group spawns nested under their source panels.
    const allPanelChildren =
      props.children.length >= 2 &&
      props.children.every(
        (id) => id.startsWith("panel-") || id.endsWith("-card"),
      );

    if (allPanelChildren) {
      return <RootGridColumn ids={props.children} children={children} />;
    }

    return (
      <div
        className={cn(
          "flex flex-col gap-3",
          props.justify ? JUSTIFY_CLASS[props.justify] : "",
          props.align ? ALIGN_CLASS[props.align] : "items-stretch",
        )}
      >
        {props.children.map((id) => (
          <div key={id} className="min-w-0">
            {children(id)}
          </div>
        ))}
      </div>
    );
  },

  Text: ({ props }) => (
    <span
      className={cn(
        "block",
        TEXT_VARIANT_CLASS[props.variant ?? "body"] ?? TEXT_VARIANT_CLASS.body,
      )}
    >
      {props.text}
    </span>
  ),

  Metric: ({ props }) => {
    const toneCls =
      props.tone === "good"
        ? "text-emerald-700"
        : props.tone === "warn"
          ? "text-amber-700"
          : props.tone === "bad"
            ? "text-rose-700"
            : "text-foreground";
    const deltaCls =
      props.tone === "good"
        ? "text-emerald-600 bg-emerald-50 border-emerald-200"
        : props.tone === "warn"
          ? "text-amber-700 bg-amber-50 border-amber-200"
          : props.tone === "bad"
            ? "text-rose-600 bg-rose-50 border-rose-200"
            : "text-muted-foreground bg-muted border-border";
    return (
      <div className="flex flex-col gap-1.5">
        <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          {props.label}
        </span>
        <div className="flex items-baseline gap-1.5">
          <span
            className={cn(
              "text-3xl font-bold tracking-tight tabular-nums leading-none",
              toneCls,
            )}
          >
            {props.value}
          </span>
          {props.unit ? (
            <span className="text-sm text-muted-foreground">{props.unit}</span>
          ) : null}
        </div>
        {props.delta ? (
          <span
            className={cn(
              "inline-flex items-center text-[10px] font-medium border rounded-full px-2 py-0.5 w-fit",
              deltaCls,
            )}
          >
            {props.delta}
          </span>
        ) : null}
      </div>
    );
  },

  BarChart: ({ props }) => {
    const computedMax = Math.max(
      ...props.bars.map((b) => b.max ?? b.value),
      0.0001,
    );
    const barTone = (t?: string) =>
      t === "good"
        ? "bg-emerald-500"
        : t === "warn"
          ? "bg-amber-500"
          : t === "bad"
            ? "bg-rose-500"
            : t === "primary"
              ? "bg-foreground"
              : "bg-muted-foreground/40";
    return (
      <div className="flex flex-col gap-2 w-full">
        {props.title ? (
          <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
            {props.title}
          </span>
        ) : null}
        <div className="flex flex-col gap-2">
          {props.bars.map((bar, i) => {
            const max = bar.max ?? computedMax;
            const pct = Math.max(0, Math.min(100, (bar.value / max) * 100));
            return (
              <div key={i} className="flex flex-col gap-1">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="text-foreground/90 truncate">
                    {bar.label}
                  </span>
                  <span className="font-mono tabular-nums text-muted-foreground shrink-0">
                    {bar.valueLabel ?? String(bar.value)}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <div
                    className={cn("h-full rounded-full", barTone(bar.tone))}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  },

  AskAffordance: ({ props }) => <AskAffordanceTrigger {...props} />,
};

export const dealDeskCatalog = createCatalog(
  dealDeskDefinitions,
  dealDeskRenderers,
  {
    catalogId: DEAL_DESK_CATALOG_ID,
    includeBasicCatalog: true,
  },
);
