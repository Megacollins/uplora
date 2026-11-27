"use client";

import { CloudOff } from "lucide-react";
import { Button } from "./ui/Button";

export function ErrorState({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <div className="card flex flex-col items-center px-6 py-12 text-center" role="alert">
      <div className="mb-4 grid size-11 place-items-center rounded-xl bg-danger-tint text-danger">
        <CloudOff className="size-5" strokeWidth={1.75} aria-hidden />
      </div>
      <h3 className="text-[15px] font-semibold">Couldn&apos;t load this</h3>
      <p className="mt-1.5 max-w-sm text-sm text-muted">{message ?? "The QIE network didn't respond. Try again in a moment."}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-5" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
