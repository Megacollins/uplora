"use client";

import { useEffect, useState } from "react";
import type { StatsJson } from "@/lib/queries";

let shared: Promise<StatsJson | null> | null = null;

/** /api/stats fetched once per page load and shared, without React Query, so the landing page stays light. */
export function useStatsLite(): StatsJson | null {
  const [data, setData] = useState<StatsJson | null>(null);
  useEffect(() => {
    let live = true;
    shared ??= fetch("/api/stats")
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
    shared.then((d) => live && setData(d));
    return () => {
      live = false;
    };
  }, []);
  return data;
}
