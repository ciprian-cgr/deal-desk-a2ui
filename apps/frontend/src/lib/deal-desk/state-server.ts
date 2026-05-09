import { promises as fs } from "node:fs";
import path from "node:path";

import type { DealDeskState, RequestState } from "./types";
import { emptyRequestState } from "./types";

// Server-side only. Single JSON file at the repo root, shared with the agent
// so a future Python tool can read/write the same state.
const STATE_FILE = path.resolve(
  process.cwd(),
  "../../data/deal-desk-state.json",
);

let cache: DealDeskState | null = null;
let writeQueue: Promise<void> = Promise.resolve();

async function load(): Promise<DealDeskState> {
  if (cache) return cache;
  try {
    const raw = await fs.readFile(STATE_FILE, "utf-8");
    cache = JSON.parse(raw) as DealDeskState;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === "ENOENT") {
      cache = {};
      await fs.mkdir(path.dirname(STATE_FILE), { recursive: true });
      await fs.writeFile(STATE_FILE, "{}\n", "utf-8");
    } else {
      throw err;
    }
  }
  return cache!;
}

async function persist(state: DealDeskState): Promise<void> {
  const next = writeQueue.then(async () => {
    await fs.writeFile(STATE_FILE, JSON.stringify(state, null, 2) + "\n", "utf-8");
  });
  writeQueue = next.catch(() => undefined);
  return next;
}

export async function readState(): Promise<DealDeskState> {
  return load();
}

export async function readRequestState(
  id: string,
): Promise<RequestState | null> {
  const state = await load();
  return state[id] ?? null;
}

export async function patchRequestState(
  id: string,
  patch: Partial<Omit<RequestState, "updatedAt">>,
): Promise<RequestState> {
  const state = await load();
  const current = state[id] ?? emptyRequestState();
  const merged: RequestState = {
    ...current,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  state[id] = merged;
  cache = state;
  await persist(state);
  return merged;
}
