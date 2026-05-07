import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Classification, Lead, ProcessingStatus } from "@/lib/types";
import { ClassificationBadge, StatusBadge } from "./_components/Badge";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const supabase = await createClient();

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const startOfYesterday = new Date(startOfToday);
  startOfYesterday.setDate(startOfYesterday.getDate() - 1);

  const [{ data: todayLeads }, { data: yesterdayLeads }, { data: recent }] =
    await Promise.all([
      supabase
        .from("leads")
        .select("classification, processing_status")
        .gte("created_at", startOfToday.toISOString()),
      supabase
        .from("leads")
        .select("classification, processing_status")
        .gte("created_at", startOfYesterday.toISOString())
        .lt("created_at", startOfToday.toISOString()),
      supabase
        .from("leads")
        .select(
          "id, name, email, business_type, classification, processing_status, created_at",
        )
        .order("created_at", { ascending: false })
        .limit(10),
    ]);

  const today = summarize(todayLeads ?? []);
  const yesterday = summarize(yesterdayLeads ?? []);

  return (
    <div className="flex-1 p-6 sm:p-10 max-w-6xl">
      <header className="mb-8">
        <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-muted)]">
          {new Date().toLocaleDateString(undefined, {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">
          Daily lead report
        </h1>
        <p className="mt-1 text-sm text-[var(--color-muted)]">
          Snapshot of inbound activity for today and yesterday.
        </p>
      </header>

      <section className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <StatCard label="Today" value={today.total} accent />
        <StatCard label="Hot" value={today.hot} tone="hot" />
        <StatCard label="Warm" value={today.warm} tone="warm" />
        <StatCard label="Cold" value={today.cold} tone="cold" />
        <StatCard
          label="Pending / failed"
          value={today.pending + today.failed}
        />
      </section>

      <section className="mt-4">
        <div className="surface p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-medium">Yesterday</h2>
            <span className="text-xs text-[var(--color-muted)]">
              {yesterday.total} leads
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <Mini label="Hot" value={yesterday.hot} />
            <Mini label="Warm" value={yesterday.warm} />
            <Mini label="Cold" value={yesterday.cold} />
            <Mini label="Pending" value={yesterday.pending} />
            <Mini label="Failed" value={yesterday.failed} />
          </div>
        </div>
      </section>

      <section className="mt-8">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold">Recent leads</h2>
          <Link
            href="/admin/leads"
            className="text-xs text-[var(--color-muted)] hover:text-[var(--color-fg)] transition"
          >
            View all →
          </Link>
        </div>
        <div className="surface overflow-hidden">
          {(recent ?? []).length === 0 ? (
            <div className="p-10 text-center text-sm text-[var(--color-muted)]">
              No leads yet. Submit one from the landing page to see it appear
              here.
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-[var(--color-subtle)] text-[var(--color-muted)] text-xs uppercase tracking-wider">
                <tr>
                  <th className="text-left px-4 py-2.5 font-medium">Name</th>
                  <th className="text-left px-4 py-2.5 font-medium hidden md:table-cell">
                    Business
                  </th>
                  <th className="text-left px-4 py-2.5 font-medium">Score</th>
                  <th className="text-left px-4 py-2.5 font-medium">Status</th>
                  <th className="text-right px-4 py-2.5 font-medium">When</th>
                </tr>
              </thead>
              <tbody>
                {(recent as Lead[]).map((lead) => (
                  <tr
                    key={lead.id}
                    className="border-t border-[var(--color-border)] hover:bg-[var(--color-subtle)]/60 transition"
                  >
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/leads/${lead.id}`}
                        className="font-medium hover:underline"
                      >
                        {lead.name}
                      </Link>
                      <div className="text-xs text-[var(--color-muted)]">
                        {lead.email}
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell text-[var(--color-muted)]">
                      {lead.business_type ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      <ClassificationBadge value={lead.classification} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge value={lead.processing_status} />
                    </td>
                    <td className="px-4 py-3 text-right text-xs text-[var(--color-muted)]">
                      {formatRelative(lead.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
}

function StatCard({
  label,
  value,
  tone,
  accent,
}: {
  label: string;
  value: number;
  tone?: Classification;
  accent?: boolean;
}) {
  const toneClass = tone
    ? {
        hot: "from-[var(--color-hot-soft)] to-transparent",
        warm: "from-[var(--color-warm-soft)] to-transparent",
        cold: "from-[var(--color-cold-soft)] to-transparent",
      }[tone]
    : accent
      ? "from-[var(--color-primary-soft)] to-transparent"
      : "from-[var(--color-subtle)] to-transparent";
  return (
    <div className="surface relative overflow-hidden p-5">
      <div
        className={`absolute inset-0 bg-gradient-to-br ${toneClass} opacity-60 pointer-events-none`}
      />
      <div className="relative">
        <div className="text-xs font-medium uppercase tracking-wider text-[var(--color-muted)]">
          {label}
        </div>
        <div className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">
          {value}
        </div>
      </div>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wider text-[var(--color-muted)]">
        {label}
      </div>
      <div className="text-xl font-semibold tabular-nums mt-1">{value}</div>
    </div>
  );
}

interface Summary {
  total: number;
  hot: number;
  warm: number;
  cold: number;
  pending: number;
  failed: number;
}

function summarize(
  rows: { classification: Classification | null; processing_status: ProcessingStatus }[],
): Summary {
  const s: Summary = {
    total: rows.length,
    hot: 0,
    warm: 0,
    cold: 0,
    pending: 0,
    failed: 0,
  };
  for (const r of rows) {
    if (r.classification === "hot") s.hot += 1;
    else if (r.classification === "warm") s.warm += 1;
    else if (r.classification === "cold") s.cold += 1;
    if (r.processing_status === "pending" || r.processing_status === "processing")
      s.pending += 1;
    if (r.processing_status === "failed") s.failed += 1;
  }
  return s;
}

function formatRelative(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60_000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}
