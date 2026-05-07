"use client";

import { useState, useTransition } from "react";
import { reprocessLead } from "./actions";

export function ReprocessButton({ leadId }: { leadId: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function onClick() {
    setError(null);
    startTransition(async () => {
      const res = await reprocessLead(leadId);
      if (!res.ok) setError(res.error ?? "Failed");
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={onClick}
        disabled={pending}
        className="inline-flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-card)] px-4 py-2 text-sm font-medium hover:bg-[var(--color-subtle)] transition disabled:opacity-60"
      >
        {pending ? (
          <>
            <Spinner /> Reprocessing…
          </>
        ) : (
          <>
            <RefreshIcon /> Reprocess
          </>
        )}
      </button>
      {error && (
        <span className="text-xs text-[var(--color-hot)] max-w-xs text-right">
          {error}
        </span>
      )}
    </div>
  );
}

function Spinner() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="size-4 animate-spin">
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeWidth="2"
        strokeOpacity="0.3"
      />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function RefreshIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="size-4">
      <path
        d="M3 12a9 9 0 0 1 15.4-6.36L21 8M21 4v4h-4M21 12a9 9 0 0 1-15.4 6.36L3 16M3 20v-4h4"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
