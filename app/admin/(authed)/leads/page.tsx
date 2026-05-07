import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { Classification, Lead, ProcessingStatus } from "@/lib/types";
import { ClassificationBadge, StatusBadge } from "../_components/Badge";
import { LeadFilters } from "./_components/LeadFilters";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;

interface SearchParams {
  q?: string;
  classification?: string;
  status?: string;
  range?: string;
  page?: string;
}

export default async function LeadsPage(props: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await props.searchParams;
  const supabase = await createClient();

  const page = Math.max(1, Number(sp.page ?? "1"));
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  let query = supabase
    .from("leads")
    .select(
      "id, name, email, phone, business_type, classification, processing_status, created_at, budget",
      { count: "exact" },
    )
    .order("created_at", { ascending: false })
    .range(from, to);

  if (
    sp.classification &&
    ["hot", "warm", "cold"].includes(sp.classification)
  ) {
    query = query.eq("classification", sp.classification);
  }
  if (
    sp.status &&
    ["pending", "processing", "processed", "failed"].includes(sp.status)
  ) {
    query = query.eq("processing_status", sp.status);
  }
  if (sp.range === "today") {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    query = query.gte("created_at", start.toISOString());
  } else if (sp.range === "7d") {
    const start = new Date();
    start.setDate(start.getDate() - 7);
    query = query.gte("created_at", start.toISOString());
  } else if (sp.range === "30d") {
    const start = new Date();
    start.setDate(start.getDate() - 30);
    query = query.gte("created_at", start.toISOString());
  }
  if (sp.q && sp.q.trim()) {
    const term = sp.q.trim().replace(/[%_]/g, "");
    query = query.or(`name.ilike.%${term}%,email.ilike.%${term}%`);
  }

  const { data, count, error } = await query;
  const leads = (data ?? []) as Lead[];
  const totalPages = Math.max(1, Math.ceil((count ?? 0) / PAGE_SIZE));

  return (
    <div className="flex-1 p-6 sm:p-10 max-w-6xl">
      <header className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Leads</h1>
          <p className="mt-1 text-sm text-[var(--color-muted)]">
            {count ?? 0} total · showing page {page} of {totalPages}
          </p>
        </div>
      </header>

      <LeadFilters initial={sp} />

      <div className="mt-5 surface overflow-hidden">
        {error ? (
          <div className="p-10 text-sm text-[var(--color-hot)]">
            Failed to load leads: {error.message}
          </div>
        ) : leads.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm text-[var(--color-muted)]">
              No leads match these filters.
            </p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-[var(--color-subtle)] text-[var(--color-muted)] text-xs uppercase tracking-wider">
              <tr>
                <th className="text-left px-4 py-2.5 font-medium">Lead</th>
                <th className="text-left px-4 py-2.5 font-medium hidden md:table-cell">
                  Business
                </th>
                <th className="text-left px-4 py-2.5 font-medium hidden lg:table-cell">
                  Budget
                </th>
                <th className="text-left px-4 py-2.5 font-medium">Score</th>
                <th className="text-left px-4 py-2.5 font-medium">Status</th>
                <th className="text-right px-4 py-2.5 font-medium">Created</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((lead) => (
                <LeadRow key={lead.id} lead={lead} />
              ))}
            </tbody>
          </table>
        )}
      </div>

      {totalPages > 1 && (
        <Pagination
          page={page}
          totalPages={totalPages}
          searchParams={sp}
        />
      )}
    </div>
  );
}

function LeadRow({ lead }: { lead: Lead }) {
  return (
    <tr className="border-t border-[var(--color-border)] hover:bg-[var(--color-subtle)]/60 transition">
      <td className="px-4 py-3">
        <Link
          href={`/admin/leads/${lead.id}`}
          className="font-medium hover:underline"
        >
          {lead.name}
        </Link>
        <div className="text-xs text-[var(--color-muted)]">{lead.email}</div>
      </td>
      <td className="px-4 py-3 text-[var(--color-muted)] hidden md:table-cell">
        {lead.business_type ?? "—"}
      </td>
      <td className="px-4 py-3 text-[var(--color-muted)] hidden lg:table-cell">
        {lead.budget ?? "—"}
      </td>
      <td className="px-4 py-3">
        <ClassificationBadge value={lead.classification} />
      </td>
      <td className="px-4 py-3">
        <StatusBadge value={lead.processing_status} />
      </td>
      <td className="px-4 py-3 text-right text-xs text-[var(--color-muted)] tabular-nums">
        {new Date(lead.created_at).toLocaleString(undefined, {
          dateStyle: "medium",
          timeStyle: "short",
        })}
      </td>
    </tr>
  );
}

function Pagination({
  page,
  totalPages,
  searchParams,
}: {
  page: number;
  totalPages: number;
  searchParams: SearchParams;
}) {
  const buildHref = (p: number) => {
    const params = new URLSearchParams();
    if (searchParams.q) params.set("q", searchParams.q);
    if (searchParams.classification)
      params.set("classification", searchParams.classification);
    if (searchParams.status) params.set("status", searchParams.status);
    if (searchParams.range) params.set("range", searchParams.range);
    if (p > 1) params.set("page", String(p));
    const qs = params.toString();
    return qs ? `/admin/leads?${qs}` : "/admin/leads";
  };
  return (
    <nav className="mt-4 flex items-center justify-end gap-2 text-sm">
      <Link
        href={buildHref(Math.max(1, page - 1))}
        aria-disabled={page === 1}
        className={`rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 py-1.5 ${
          page === 1
            ? "pointer-events-none opacity-40"
            : "hover:bg-[var(--color-subtle)]"
        }`}
      >
        Previous
      </Link>
      <span className="text-[var(--color-muted)] text-xs px-2">
        Page {page} / {totalPages}
      </span>
      <Link
        href={buildHref(Math.min(totalPages, page + 1))}
        aria-disabled={page === totalPages}
        className={`rounded-[var(--radius-sm)] border border-[var(--color-border)] px-3 py-1.5 ${
          page === totalPages
            ? "pointer-events-none opacity-40"
            : "hover:bg-[var(--color-subtle)]"
        }`}
      >
        Next
      </Link>
    </nav>
  );
}

// Force re-export so Next picks up types properly
export type { Classification, ProcessingStatus };
