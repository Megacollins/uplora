"use client";

import { useEffect, useState } from "react";
import type { ReturnsJson, StatsJson } from "@/lib/queries";

const shared = new Map<string, Promise<unknown>>();

/** GET once per page load and share between components, without React Query, so the landing page stays light. */
function useLite<T>(path: string): { data: T | null; loaded: boolean } {
  const [state, setState] = useState<{ data: T | null; loaded: boolean }>({ data: null, loaded: false });
  useEffect(() => {
    let live = true;
    if (!shared.has(path))
      shared.set(
        path,
        fetch(path)
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
      );
    (shared.get(path) as Promise<T | null>).then((d) => live && setState({ data: d, loaded: true }));
    return () => {
      live = false;
    };
  }, [path]);
  return state;
}

export function useStatsLite(): StatsJson | null {
  return useLite<StatsJson>("/api/stats").data;
}

export function useStatsLiteState() {
  return useLite<StatsJson>("/api/stats");
}

export function useReturnsLite() {
  return useLite<ReturnsJson>("/api/returns");
}
