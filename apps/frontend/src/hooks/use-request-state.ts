"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { RequestState } from "@/lib/deal-desk/types";
import { emptyRequestState } from "@/lib/deal-desk/types";

type Patch = Partial<Omit<RequestState, "updatedAt">>;

export function useRequestState(requestId: string | null) {
  const [state, setState] = useState<RequestState | null>(null);
  const [saving, setSaving] = useState(false);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingPatch = useRef<Patch>({});

  useEffect(() => {
    if (!requestId) {
      setState(null);
      return;
    }
    let cancelled = false;
    fetch(`/api/deal-desk/state/${requestId}`)
      .then((r) => r.json())
      .then((data: RequestState | null) => {
        if (cancelled) return;
        setState(data ?? emptyRequestState());
      })
      .catch(() => {
        if (cancelled) return;
        setState(emptyRequestState());
      });
    return () => {
      cancelled = true;
    };
  }, [requestId]);

  const flushSave = useCallback(async (id: string, patch: Patch) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/deal-desk/state/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        const fresh = (await res.json()) as RequestState;
        setState(fresh);
      }
    } finally {
      setSaving(false);
    }
  }, []);

  const save = useCallback(
    (patch: Patch, opts?: { immediate?: boolean }) => {
      if (!requestId) return;
      // Optimistic
      setState((prev) => ({
        ...(prev ?? emptyRequestState()),
        ...patch,
      }));
      // Merge into pending
      pendingPatch.current = { ...pendingPatch.current, ...patch };

      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
        debounceTimer.current = null;
      }

      const flush = () => {
        const toSend = pendingPatch.current;
        pendingPatch.current = {};
        debounceTimer.current = null;
        void flushSave(requestId, toSend);
      };

      if (opts?.immediate) {
        flush();
      } else {
        debounceTimer.current = setTimeout(flush, 500);
      }
    },
    [requestId, flushSave],
  );

  // Flush on unmount so notes-in-flight don't get lost when navigating back.
  useEffect(() => {
    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
        debounceTimer.current = null;
        if (requestId && Object.keys(pendingPatch.current).length > 0) {
          const toSend = pendingPatch.current;
          pendingPatch.current = {};
          void fetch(`/api/deal-desk/state/${requestId}`, {
            method: "PATCH",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(toSend),
          });
        }
      }
    };
  }, [requestId]);

  return { state, save, saving };
}
