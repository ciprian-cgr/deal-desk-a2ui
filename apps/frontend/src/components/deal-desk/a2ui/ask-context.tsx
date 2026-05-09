"use client";

import { createContext, useContext } from "react";

export type AskHandler = (sourceId: string, prompt: string) => void;

export const AskContext = createContext<AskHandler | null>(null);

export function useAsk(): AskHandler {
  const handler = useContext(AskContext);
  if (!handler) {
    return () => {
      // Provider not mounted — no-op (avoids null deref on stray renders).
    };
  }
  return handler;
}

/**
 * Spawn-tree context: lets the root grid renderer know which spawn
 * cards belong to which source panel, so spawns can render NESTED
 * beneath their source rather than as flat siblings.
 *
 * Convention: AskAffordance.sourceId === parent panel id (e.g. "panel-margin"
 * or "spawn-XYZ-card" for a spawn's own ✨). When the operator picks a
 * prompt, we record { sourceId, topId } in expandedCards. The grid renderer
 * uses bySource[panelId] to look up which spawn cards to render under each
 * panel, and spawnIds (the set of all spawn topIds) to filter spawns out of
 * the top-level grid flow so they only appear in their nested slot.
 */
export interface SpawnTree {
  bySource: Record<string, string[]>;
  spawnIds: Set<string>;
}

export const SpawnContext = createContext<SpawnTree>({
  bySource: {},
  spawnIds: new Set(),
});

export function useSpawnTree(): SpawnTree {
  return useContext(SpawnContext);
}
