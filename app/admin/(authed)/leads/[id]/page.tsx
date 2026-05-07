import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type {
  Classification,
  Lead,
  RiskFlag,
  ScoreBreakdownRow,
} from "@/lib/types";
import { StatusBadge } from "../../_components/Badge";
import { ReprocessButton } from "./ReprocessButton";

export const dynamic = "force-dynamic";

const CLASS_TONE: Record<
  Classification,
  { ring: string; chip: string; chipBg: string; label: string }
> = {
  hot: {
    ring: "var(--color-hot)",
    chip: "var(--color-hot)",
    chipBg: "var(--color-hot-soft)",
    label: "HOT",
  },
  warm: {
    ring: "var(--color-warm)",
    chip: "var(--color-warm)",
    chipBg: "var(--color-warm-soft)",
    label: "WARM",
  },
  cold: {
    ring: "var(--color-cold)",
    chip: "var(--color-cold)",
    chipBg: "var(--color-cold-soft)",
    label: "COLD",
  },
};

export default async function LeadDetailPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("leads")
    .select("*")
    .eq("id", id)
    .single<Lead>();

  if (error || !data) notFound();
  const lead = data;
  const tone = lead.classification ? CLASS_TONE[lead.classification] : null;

  return (
    <div className="flex-1 p-6 sm:p-8 max-w-6xl">
      {/* Top breadcrumb / context */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--color-muted)]">
        <Link
          href="/admin/leads"
          className="hover:text-[var(--color-fg)] transition"
        >
          ← Leads
        </Link>
        <span>/</span>
        <span className="font-mono">{lead.lead_ref}</span>
        <span>·</span>
        <span>received {formatRelative(lead.created_at)}</span>
        <StatusBadge value={lead.processing_status} />
      </div>

      {/* Hero card */}
      <section className="mt-4 surface p-6 sm:p-8 relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 opacity-50"
          style={{
            background: tone
              ? `radial-gradient(ellipse 60% 100% at 0% 0%, ${tone.chipBg}, transparent 60%)`
              : undefined,
          }}
        />
        <div className="relative flex flex-col sm:flex-row items-start gap-5">
          <Avatar name={lead.name} />
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight">
              {lead.name}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[var(--color-muted)]">
              <a
                href={`mailto:${lead.email}`}
                className="hover:text-[var(--color-fg)]"
              >
                {lead.email}
              </a>
              {lead.phone && (
                <>
                  <span className="text-[var(--color-border)]">·</span>
                  <a
                    href={`tel:${lead.phone.replace(/\s+/g, "")}`}
                    className="hover:text-[var(--color-fg)]"
                  >
                    {lead.phone}
                  </a>
                </>
              )}
              <span className="text-[var(--color-border)]">·</span>
              <span>
                Lead ID: <span className="font-mono">{lead.lead_ref}</span>
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {lead.business_type && (
                <Pill icon="briefcase">{lead.business_type}</Pill>
              )}
              {isMeaningful(lead.website_url) && (
                <Pill icon="globe">
                  {lead.website_url}
                  {lead.website_da ? ` · DA ${lead.website_da}` : ""}
                </Pill>
              )}
              {isMeaningful(lead.location) && (
                <Pill icon="pin">{lead.location}</Pill>
              )}
              <Pill icon="clock">
                Submitted {formatRelative(lead.created_at)} ·{" "}
                {new Date(lead.created_at).toLocaleTimeString(undefined, {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </Pill>
            </div>
          </div>
          <div className="flex flex-col items-stretch sm:items-end gap-2">
            {lead.phone && (
              <a
                href={`tel:${lead.phone.replace(/\s+/g, "")}`}
                className="inline-flex items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-4 py-2.5 text-sm font-medium text-[var(--color-primary-fg)] hover:opacity-90 transition"
              >
                <PhoneIcon /> Call now
              </a>
            )}
            <ReprocessButton leadId={lead.id} />
            {lead.recommended_owner && (
              <p className="mt-2 text-xs text-[var(--color-muted)] sm:text-right">
                Assigned to{" "}
                <span className="font-medium text-[var(--color-fg)]">
                  {lead.recommended_owner.split("·")[0].trim()}
                </span>
              </p>
            )}
          </div>
        </div>
      </section>

      {lead.processing_status === "failed" && lead.processing_error && (
        <div className="mt-5 rounded-[var(--radius-md)] border border-[var(--color-hot-soft)] bg-[var(--color-hot-soft)] p-4">
          <p className="text-xs font-medium text-[var(--color-hot)] uppercase tracking-wider">
            Last processing error
          </p>
          <pre className="mt-2 text-xs whitespace-pre-wrap break-all text-[var(--color-fg)] font-mono">
            {lead.processing_error}
          </pre>
        </div>
      )}

      {/* Three intelligence cards */}
      <section className="mt-5 grid grid-cols-1 lg:grid-cols-3 gap-4">
        <CompositeScoreCard lead={lead} tone={tone} />
        <ConversionCard lead={lead} />
        <SignalsCard lead={lead} />
      </section>

      {/* Score breakdown */}
      {lead.score_breakdown && lead.score_breakdown.length > 0 && (
        <section className="mt-5 surface p-6">
          <div className="flex flex-wrap items-end justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold">AI score breakdown</h2>
              <p className="text-xs text-[var(--color-muted)] mt-0.5">
                {lead.score_breakdown.length} weighted signals
                {lead.model_used ? ` · ${lead.model_used}` : ""}
                {lead.processing_duration_ms
                  ? ` · ${(lead.processing_duration_ms / 1000).toFixed(2)}s`
                  : ""}
                {lead.tokens_used ? ` · ${lead.tokens_used} tokens` : ""}
              </p>
            </div>
            <span className="chip">model: {lead.model_used ?? "—"}</span>
          </div>
          <BreakdownTable rows={lead.score_breakdown} />
        </section>
      )}

      {/* Submission details */}
      <section className="mt-5 surface p-6">
        <h2 className="text-base font-semibold mb-4">Submission details</h2>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-sm">
          <Detail label="Phone" value={lead.phone} />
          <Detail label="Business type" value={lead.business_type} />
          <Detail label="Budget" value={lead.budget} />
          <Detail
            label="Estimated deal"
            value={lead.deal_size_estimate}
          />
        </dl>
        <div className="mt-5 pt-5 border-t border-[var(--color-border)]">
          <dt className="text-xs uppercase tracking-wider text-[var(--color-muted)]">
            Requirement
          </dt>
          <dd className="mt-2 text-sm whitespace-pre-wrap leading-relaxed">
            {lead.requirement || "—"}
          </dd>
        </div>
      </section>

      {/* AI reasoning */}
      {lead.classification_reasoning && (
        <section className="mt-5 surface p-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold">AI reasoning</h2>
            {lead.processed_at && (
              <span className="text-xs text-[var(--color-muted)]">
                Processed {new Date(lead.processed_at).toLocaleString()}
              </span>
            )}
          </div>
          <p className="text-sm leading-relaxed">
            {lead.classification_reasoning}
          </p>
        </section>
      )}

      {/* Customer email */}
      <section className="mt-5 surface p-6">
        <h2 className="text-base font-semibold mb-4">
          Personalized customer email
        </h2>
        {lead.generated_email ? (
          <div className="space-y-4">
            <div>
              <dt className="text-xs uppercase tracking-wider text-[var(--color-muted)]">
                Subject
              </dt>
              <dd className="mt-1 text-sm font-medium">
                {lead.generated_email_subject || "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wider text-[var(--color-muted)]">
                Body
              </dt>
              <dd className="mt-1 text-sm whitespace-pre-wrap leading-relaxed rounded-[var(--radius-sm)] bg-[var(--color-subtle)] p-4 font-mono">
                {lead.generated_email}
              </dd>
            </div>
          </div>
        ) : (
          <p className="text-sm text-[var(--color-muted)]">
            Email not generated yet. Try reprocessing if this lead has been
            stuck.
          </p>
        )}
      </section>
    </div>
  );
}

/* ────────────────────────────────────────────────────────── */

function CompositeScoreCard({
  lead,
  tone,
}: {
  lead: Lead;
  tone: ReturnType<typeof getTone>;
}) {
  const score = lead.composite_score;
  return (
    <div className="surface p-6 flex flex-col">
      <h3 className="text-xs font-medium uppercase tracking-wider text-[var(--color-muted)] flex items-center justify-between">
        <span>AI Composite Score</span>
        <SparkleIcon />
      </h3>
      <div className="flex-1 flex items-center justify-center py-6">
        <ScoreRing
          score={score ?? 0}
          color={tone?.ring ?? "var(--color-primary)"}
          label={tone?.label ?? "—"}
          labelColor={tone?.chip}
          labelBg={tone?.chipBg}
        />
      </div>
      <div className="flex items-center justify-center gap-3 text-xs text-[var(--color-muted)] flex-wrap">
        {lead.conversion_probability != null && (
          <span>CR · {lead.conversion_probability}%</span>
        )}
        {lead.deal_size_estimate && (
          <>
            <span className="text-[var(--color-border)]">·</span>
            <span>Deal · {lead.deal_size_estimate}</span>
          </>
        )}
        {lead.confidence_pct != null && (
          <>
            <span className="text-[var(--color-border)]">·</span>
            <span>Conf · {Number(lead.confidence_pct).toFixed(1)}%</span>
          </>
        )}
      </div>
    </div>
  );
}

function ConversionCard({ lead }: { lead: Lead }) {
  const cp = lead.conversion_probability ?? 0;
  return (
    <div className="surface p-6">
      <h3 className="text-xs font-medium uppercase tracking-wider text-[var(--color-muted)]">
        Conversion Probability
      </h3>
      <div className="mt-3 text-5xl font-semibold tracking-tight tabular-nums">
        {lead.conversion_probability != null
          ? `${lead.conversion_probability}%`
          : "—"}
      </div>
      <div className="mt-3 h-1.5 w-full rounded-full bg-[var(--color-subtle)] overflow-hidden">
        <div
          className="h-full rounded-full bg-[var(--color-primary)]"
          style={{ width: `${cp}%` }}
        />
      </div>
      <dl className="mt-5 space-y-2.5 text-sm">
        <Row
          k="Industry avg"
          v={
            lead.industry_avg_probability != null
              ? `${lead.industry_avg_probability}%`
              : "—"
          }
        />
        <Row
          k="Predicted close"
          v={
            lead.predicted_close_days != null
              ? `${lead.predicted_close_days} days`
              : "—"
          }
        />
        <Row k="Best contact window" v={lead.best_contact_window ?? "—"} />
        <Row k="Channel mix" v={lead.channel_mix ?? "—"} />
      </dl>
    </div>
  );
}

function SignalsCard({ lead }: { lead: Lead }) {
  const flags = lead.risk_flags ?? [];
  const signals = lead.positive_signals ?? [];
  return (
    <div className="surface p-6 flex flex-col">
      <h3 className="text-xs font-medium uppercase tracking-wider text-[var(--color-muted)]">
        Risk flags
      </h3>
      <div className="mt-2 text-5xl font-semibold tabular-nums">
        {flags.length}
      </div>
      <p
        className={`text-xs ${
          flags.length === 0
            ? "text-[var(--color-accent)]"
            : "text-[var(--color-muted)]"
        }`}
      >
        {flags.length === 0
          ? "no risk flags detected"
          : `${flags.length} risk${flags.length === 1 ? "" : "s"} flagged`}
      </p>
      {flags.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {flags.map((f, i) => (
            <RiskItem key={i} flag={f} />
          ))}
        </ul>
      )}

      <div className="mt-5 pt-5 border-t border-[var(--color-border)]">
        <h4 className="text-xs font-medium uppercase tracking-wider text-[var(--color-muted)]">
          Positive signals
        </h4>
        {signals.length === 0 ? (
          <p className="mt-2 text-xs text-[var(--color-muted)]">—</p>
        ) : (
          <ul className="mt-2 space-y-1.5">
            {signals.map((s, i) => (
              <li
                key={i}
                className="flex items-start gap-2 text-sm leading-snug"
              >
                <CheckIcon />
                <span>{s}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {lead.recommended_owner && (
        <div className="mt-5 pt-5 border-t border-[var(--color-border)]">
          <h4 className="text-xs font-medium uppercase tracking-wider text-[var(--color-muted)]">
            Recommended owner
          </h4>
          <p className="mt-1 text-sm font-medium">{lead.recommended_owner}</p>
        </div>
      )}
    </div>
  );
}

function BreakdownTable({ rows }: { rows: ScoreBreakdownRow[] }) {
  return (
    <div className="overflow-x-auto -mx-2 px-2">
      <table className="w-full text-sm">
        <thead className="text-[var(--color-muted)]">
          <tr className="text-xs uppercase tracking-wider">
            <th className="text-left font-medium pb-2 pr-4">Signal</th>
            <th className="text-right font-medium pb-2 pr-4">Weight</th>
            <th className="text-right font-medium pb-2 pr-4">Score</th>
            <th className="text-left font-medium pb-2">Note</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr
              key={i}
              className="border-t border-[var(--color-border)] align-top"
            >
              <td className="py-2.5 pr-4 font-medium">{r.signal}</td>
              <td className="py-2.5 pr-4 text-right tabular-nums text-[var(--color-muted)]">
                {(Number(r.weight) * 100).toFixed(0)}%
              </td>
              <td className="py-2.5 pr-4 text-right">
                <ScoreBar score={Number(r.score)} />
              </td>
              <td className="py-2.5 text-[var(--color-muted)] leading-relaxed">
                {r.note}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ScoreRing({
  score,
  color,
  label,
  labelColor,
  labelBg,
}: {
  score: number;
  color: string;
  label: string;
  labelColor?: string;
  labelBg?: string;
}) {
  const r = 64;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, score));
  const dash = (pct / 100) * c;
  return (
    <div className="relative flex items-center justify-center">
      <svg width="160" height="160" viewBox="0 0 160 160" className="-rotate-90">
        <circle
          cx="80"
          cy="80"
          r={r}
          fill="none"
          stroke="var(--color-subtle)"
          strokeWidth="10"
        />
        <circle
          cx="80"
          cy="80"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${c - dash}`}
          style={{ transition: "stroke-dasharray 600ms ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-semibold tabular-nums leading-none">
          {Math.round(pct)}
        </span>
        <span className="text-xs text-[var(--color-muted)] mt-1">/ 100</span>
        <span
          className="mt-2 inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
          style={{
            color: labelColor ?? "var(--color-fg)",
            background: labelBg ?? "var(--color-subtle)",
          }}
        >
          {label}
        </span>
      </div>
    </div>
  );
}

function ScoreBar({ score }: { score: number }) {
  const pct = Math.max(0, Math.min(100, score));
  return (
    <div className="inline-flex items-center gap-2">
      <span className="tabular-nums w-8 text-right">{Math.round(pct)}</span>
      <div className="hidden sm:block h-1.5 w-20 rounded-full bg-[var(--color-subtle)] overflow-hidden">
        <div
          className="h-full bg-[var(--color-primary)]"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function RiskItem({ flag }: { flag: RiskFlag }) {
  const tone =
    flag.severity === "high"
      ? "var(--color-hot)"
      : flag.severity === "medium"
        ? "var(--color-warm)"
        : "var(--color-cold)";
  const bg =
    flag.severity === "high"
      ? "var(--color-hot-soft)"
      : flag.severity === "medium"
        ? "var(--color-warm-soft)"
        : "var(--color-cold-soft)";
  return (
    <li className="flex items-center gap-2 text-sm">
      <span
        className="inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider"
        style={{ color: tone, background: bg }}
      >
        {flag.severity}
      </span>
      <span className="text-[var(--color-fg)]">{flag.label}</span>
    </li>
  );
}

function Avatar({ name }: { name: string }) {
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <div
      className="size-14 shrink-0 rounded-full grid place-items-center text-base font-semibold"
      style={{
        background:
          "linear-gradient(135deg, oklch(0.78 0.16 290), oklch(0.74 0.16 165))",
        color: "white",
      }}
    >
      {initials}
    </div>
  );
}

function Pill({
  icon,
  children,
}: {
  icon: "briefcase" | "globe" | "pin" | "clock";
  children: React.ReactNode;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-card)] px-2 py-1 text-xs text-[var(--color-muted)]">
      <PillIcon kind={icon} />
      <span className="text-[var(--color-fg)]">{children}</span>
    </span>
  );
}

function PillIcon({ kind }: { kind: "briefcase" | "globe" | "pin" | "clock" }) {
  if (kind === "briefcase")
    return (
      <svg viewBox="0 0 24 24" className="size-3.5" fill="none">
        <path
          d="M4 8h16v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V8Zm5-3h6a1 1 0 0 1 1 1v2H8V6a1 1 0 0 1 1-1Z"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      </svg>
    );
  if (kind === "globe")
    return (
      <svg viewBox="0 0 24 24" className="size-3.5" fill="none">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      </svg>
    );
  if (kind === "pin")
    return (
      <svg viewBox="0 0 24 24" className="size-3.5" fill="none">
        <path
          d="M12 22s7-7.13 7-12a7 7 0 1 0-14 0c0 4.87 7 12 7 12Z"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <circle cx="12" cy="10" r="2.5" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    );
  return (
    <svg viewBox="0 0 24 24" className="size-3.5" fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
      <path d="M12 7v5l3 2" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none">
      <path
        d="M5 3.5h3l2 5-2.5 1.5a11 11 0 0 0 6.5 6.5L15.5 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 5.5a2 2 0 0 1 2-2Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SparkleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-3.5" fill="none">
      <path
        d="m12 3 1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3Zm6 11 .8 2.4L21 17l-2.2.6L18 20l-.8-2.4L15 17l2.2-.6L18 14Z"
        fill="currentColor"
        opacity="0.8"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-4 mt-0.5 shrink-0 text-[var(--color-accent)]"
      fill="none"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="m8.5 12 2.5 2.5L15.5 9.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-[var(--color-muted)]">{k}</span>
      <span className="font-medium tabular-nums text-right">{v}</span>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wider text-[var(--color-muted)]">
        {label}
      </dt>
      <dd className="mt-1 text-sm">{value || "—"}</dd>
    </div>
  );
}

function getTone(c: Classification | null) {
  return c ? CLASS_TONE[c] : null;
}

// Gemini sometimes returns the literal string "null" for nullable fields.
function isMeaningful(v: string | null | undefined): v is string {
  if (!v) return false;
  const s = v.trim().toLowerCase();
  return s !== "" && s !== "null" && s !== "undefined" && s !== "n/a";
}

function formatRelative(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60_000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
}
