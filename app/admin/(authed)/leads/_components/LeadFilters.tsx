"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

const CLASSIFICATIONS = [
  { v: "", label: "All scores" },
  { v: "hot", label: "Hot" },
  { v: "warm", label: "Warm" },
  { v: "cold", label: "Cold" },
];

const STATUSES = [
  { v: "", label: "All statuses" },
  { v: "pending", label: "Pending" },
  { v: "processing", label: "Processing" },
  { v: "processed", label: "Processed" },
  { v: "failed", label: "Failed" },
];

const RANGES = [
  { v: "", label: "All time" },
  { v: "today", label: "Today" },
  { v: "7d", label: "Last 7 days" },
  { v: "30d", label: "Last 30 days" },
];

export function LeadFilters({
  initial,
}: {
  initial: {
    q?: string;
    classification?: string;
    status?: string;
    range?: string;
  };
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();

  function update(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("page");
    startTransition(() => {
      router.replace(`/admin/leads?${next.toString()}`);
    });
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    update("q", String(fd.get("q") ?? ""));
  }

  return (
    <div
      className={`surface p-3 flex flex-wrap items-center gap-2 ${pending ? "opacity-70" : ""}`}
    >
      <form onSubmit={onSubmit} className="flex-1 min-w-[220px]">
        <input
          name="q"
          defaultValue={initial.q ?? ""}
          placeholder="Search by name or email…"
          className="w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-input)] px-3 py-2 text-sm focus:outline-none focus:border-[var(--color-primary)]"
        />
      </form>
      <Select
        value={initial.classification ?? ""}
        options={CLASSIFICATIONS}
        onChange={(v) => update("classification", v)}
      />
      <Select
        value={initial.status ?? ""}
        options={STATUSES}
        onChange={(v) => update("status", v)}
      />
      <Select
        value={initial.range ?? ""}
        options={RANGES}
        onChange={(v) => update("range", v)}
      />
    </div>
  );
}

function Select({
  value,
  options,
  onChange,
}: {
  value: string;
  options: { v: string; label: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-input)] px-3 py-2 text-sm focus:outline-none focus:border-[var(--color-primary)]"
    >
      {options.map((o) => (
        <option key={o.v} value={o.v}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
