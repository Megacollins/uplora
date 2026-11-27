"use client";

import { useEffect, useState } from "react";

/** Seconds remaining until `target` (unix seconds), ticking every second. */
export function useCountdown(target: number | null | undefined) {
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  useEffect(() => {
    if (!target) return;
    const t = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(t);
  }, [target]);
  return target ? Math.max(0, target - now) : 0;
}
