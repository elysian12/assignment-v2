import type { Classification, ProcessingStatus } from "@/lib/types";

const CLASSIFICATION_STYLES: Record<Classification, string> = {
  hot: "bg-[var(--color-hot-soft)] text-[var(--color-hot)]",
  warm: "bg-[var(--color-warm-soft)] text-[var(--color-warm)]",
  cold: "bg-[var(--color-cold-soft)] text-[var(--color-cold)]",
};

const STATUS_STYLES: Record<ProcessingStatus, string> = {
  pending: "bg-[var(--color-subtle)] text-[var(--color-muted)]",
  processing:
    "bg-[var(--color-primary-soft)] text-[var(--color-primary)] animate-pulse",
  processed:
    "bg-[color-mix(in_oklch,var(--color-accent)_15%,transparent)] text-[var(--color-accent)]",
  failed: "bg-[var(--color-hot-soft)] text-[var(--color-hot)]",
};

export function ClassificationBadge({
  value,
}: {
  value: Classification | null;
}) {
  if (!value) {
    return (
      <span className="inline-flex items-center rounded-full bg-[var(--color-subtle)] px-2 py-0.5 text-xs text-[var(--color-muted)]">
        —
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium uppercase tracking-wider ${CLASSIFICATION_STYLES[value]}`}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {value}
    </span>
  );
}

export function StatusBadge({ value }: { value: ProcessingStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_STYLES[value]}`}
    >
      {value}
    </span>
  );
}
