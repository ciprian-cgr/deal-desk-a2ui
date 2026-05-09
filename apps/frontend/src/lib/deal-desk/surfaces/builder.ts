/**
 * Tiny helper for assembling A2UI v0.9 surfaces in code rather than as
 * hand-written JSON. Each builder fn pushes a component into the shared
 * list and returns its id, so compositions read top-down.
 *
 *   const root = b.column([
 *     b.card(b.column([
 *       b.text("Margin", { variant: "h3" }),
 *       b.gauge({ label: "Margin", value: 0.32, min: 0, max: 0.6 }),
 *     ])),
 *   ], { id: "root" });
 */

export type A2UIComponent = Record<string, unknown> & {
  id: string;
  component: string;
};

export type A2UIMessage =
  | {
      version: "v0.9";
      createSurface: {
        surfaceId: string;
        catalogId?: string;
        sendDataModel?: boolean;
      };
    }
  | {
      version: "v0.9";
      updateComponents: {
        surfaceId: string;
        components: A2UIComponent[];
      };
    };

interface IdOpts {
  id?: string;
}

export interface SurfaceBuilder {
  text: (
    text: string,
    opts?: IdOpts & { variant?: "h1" | "h2" | "h3" | "body" | "caption" },
  ) => string;
  badge: (
    text: string,
    tone: "info" | "success" | "warn" | "danger" | "neutral",
    opts?: IdOpts,
  ) => string;
  divider: (opts?: IdOpts & { axis?: "horizontal" | "vertical" }) => string;
  row: (
    children: string[],
    opts?: IdOpts & {
      justify?: "start" | "center" | "end" | "spaceBetween" | "spaceAround";
      align?: "start" | "center" | "end" | "stretch" | "baseline";
      gap?: number;
    },
  ) => string;
  column: (
    children: string[],
    opts?: IdOpts & {
      justify?: "start" | "center" | "end" | "spaceBetween" | "spaceAround";
      align?: "start" | "center" | "end" | "stretch";
      gap?: number;
    },
  ) => string;
  card: (child: string, opts?: IdOpts) => string;
  panel: (
    args: { body: string; corner?: string },
    opts?: IdOpts,
  ) => string;
  gauge: (
    props: {
      label: string;
      value: number;
      min: number;
      max: number;
      unit?: string;
      thresholds?: Array<{
        at: number;
        label: string;
        tone: "warn" | "danger" | "info";
      }>;
      annotation?: string;
    },
    opts?: IdOpts,
  ) => string;
  scatterplot: (
    props: {
      title: string;
      xLabel: string;
      yLabel: string;
      points: Array<{
        x: number;
        y: number;
        label: string;
        isCurrent?: boolean;
      }>;
    },
    opts?: IdOpts,
  ) => string;
  lineChart: (
    props: {
      title: string;
      xLabel: string;
      yLabel: string;
      series: Array<{
        name: string;
        tone?: "primary" | "muted" | "warn";
        points: Array<{ x: number; y: number }>;
      }>;
      annotation?: string;
    },
    opts?: IdOpts,
  ) => string;
  affordance: (sourceId: string, prompts: string[], opts?: IdOpts) => string;
  components: A2UIComponent[];
}

export function makeBuilder(prefix = ""): SurfaceBuilder {
  const components: A2UIComponent[] = [];
  let counter = 0;
  const auto = (kind: string) => `${prefix}${kind}-${++counter}`;

  const push = <T extends Omit<A2UIComponent, "id">>(
    kind: string,
    body: T,
    opts?: IdOpts,
  ): string => {
    const id = opts?.id ?? auto(kind);
    components.push({ id, ...body } as A2UIComponent);
    return id;
  };

  return {
    components,
    text: (text, opts) =>
      push("txt", { component: "Text", text, variant: opts?.variant }, opts),
    badge: (text, tone, opts) =>
      push("bdg", { component: "Badge", text, tone }, opts),
    divider: (opts) =>
      push("div", { component: "Divider", axis: opts?.axis ?? "horizontal" }, opts),
    row: (children, opts) => {
      const body: Record<string, unknown> = { component: "Row", children };
      if (opts?.justify) body.justify = opts.justify;
      if (opts?.align) body.align = opts.align;
      return push("row", body as Omit<A2UIComponent, "id">, opts);
    },
    column: (children, opts) => {
      const body: Record<string, unknown> = { component: "Column", children };
      if (opts?.justify) body.justify = opts.justify;
      if (opts?.align) body.align = opts.align;
      return push("col", body as Omit<A2UIComponent, "id">, opts);
    },
    card: (child, opts) => push("card", { component: "Card", child }, opts),
    panel: ({ body, corner }, opts) =>
      push("pnl", { component: "Panel", body, corner }, opts),
    gauge: (props, opts) => push("gau", { component: "Gauge", ...props }, opts),
    scatterplot: (props, opts) =>
      push("sct", { component: "Scatterplot", ...props }, opts),
    lineChart: (props, opts) =>
      push("lin", { component: "LineChart", ...props }, opts),
    affordance: (sourceId, prompts, opts) =>
      push("ask", { component: "AskAffordance", sourceId, prompts }, opts),
  };
}

export function buildMessages(
  surfaceId: string,
  catalogId: string,
  build: (b: SurfaceBuilder) => string,
): A2UIMessage[] {
  const b = makeBuilder();
  const rootId = build(b);
  if (rootId !== "root") {
    // Caller forgot { id: "root" } on the outer container — fail loud.
    throw new Error(
      `A2UI surface root must have id="root"; got "${rootId}". Pass { id: "root" } to the outer container.`,
    );
  }
  return [
    { version: "v0.9", createSurface: { surfaceId, catalogId } },
    { version: "v0.9", updateComponents: { surfaceId, components: b.components } },
  ];
}
