"use client";

import { useActionState } from "react";
import { updatePrompt, type UpdatePromptState } from "./actions";

const initial: UpdatePromptState = { status: "idle" };

export function PromptForm({ initialValue }: { initialValue: string }) {
  const [state, action, pending] = useActionState(updatePrompt, initial);

  return (
    <form action={action} className="surface p-6 space-y-4">
      <textarea
        name="value"
        defaultValue={initialValue}
        rows={18}
        spellCheck={false}
        className="block w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-input)] px-3.5 py-2.5 text-sm font-mono leading-relaxed focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[color-mix(in_oklch,var(--color-primary)_25%,transparent)] resize-y min-h-[280px]"
        required
      />
      <div className="flex items-center justify-between gap-3">
        <div className="text-xs">
          {state.status === "success" && (
            <span className="text-[var(--color-accent)]">
              Saved. New leads will use the updated prompt.
            </span>
          )}
          {state.status === "error" && (
            <span className="text-[var(--color-hot)]">{state.error}</span>
          )}
        </div>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-fg)] px-5 py-2.5 text-sm font-medium text-[var(--color-bg)] transition hover:opacity-90 disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save prompt"}
        </button>
      </div>
    </form>
  );
}
