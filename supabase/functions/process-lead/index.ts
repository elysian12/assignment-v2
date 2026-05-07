// Supabase Edge Function — runs on Deno.
// Triggered by a Postgres database webhook on INSERT into public.leads.
// Also accepts manual re-runs from the admin panel: POST { record: { id } }.

// deno-lint-ignore-file no-explicit-any
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@6";

interface WebhookPayload {
  type?: string;
  table?: string;
  record?: { id?: string } & Record<string, any>;
  old_record?: any;
}

interface LeadRow {
  id: string;
  lead_ref: string | null;
  name: string;
  email: string;
  phone: string | null;
  business_type: string | null;
  requirement: string | null;
  budget: string | null;
}

interface RiskFlag { label: string; severity: "low" | "medium" | "high" }
interface BreakdownRow { signal: string; weight: number; score: number; note: string }

interface GeminiOutput {
  classification: "hot" | "warm" | "cold";
  reasoning: string;
  composite_score: number;
  conversion_probability: number;
  industry_avg_probability: number;
  predicted_close_days: number;
  best_contact_window: string;
  channel_mix: string;
  deal_size_estimate: string;
  confidence_pct: number;
  risk_flags: RiskFlag[];
  positive_signals: string[];
  recommended_owner: string;
  score_breakdown: BreakdownRow[];
  website_url: string | null;
  location: string | null;
  customer_email_subject: string;
  customer_email_body: string;
}

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY")!;
const GEMINI_MODEL = Deno.env.get("GEMINI_MODEL") ?? "gemini-2.5-flash";
const SMTP_HOST = Deno.env.get("SMTP_HOST")!;
const SMTP_PORT = Number(Deno.env.get("SMTP_PORT") ?? "465");
const SMTP_USER = Deno.env.get("SMTP_USER")!;
const SMTP_PASS = Deno.env.get("SMTP_PASS")!;
const SMTP_FROM = Deno.env.get("SMTP_FROM") ?? SMTP_USER;
const ADMIN_BASE_URL = Deno.env.get("ADMIN_BASE_URL") ?? "";

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("method not allowed", { status: 405 });

  let payload: WebhookPayload;
  try { payload = await req.json(); }
  catch { return new Response("invalid json", { status: 400 }); }

  const leadId = payload?.record?.id;
  if (!leadId) return new Response("missing record.id", { status: 400 });

  try {
    await processLead(leadId);
    return Response.json({ ok: true, leadId });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("process-lead failed", leadId, message);
    await supabase
      .from("leads")
      .update({
        processing_status: "failed",
        processing_error: message.slice(0, 4000),
      })
      .eq("id", leadId);
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
});

async function processLead(leadId: string) {
  await supabase
    .from("leads")
    .update({ processing_status: "processing", processing_error: null })
    .eq("id", leadId);

  const { data: lead, error: leadErr } = await supabase
    .from("leads")
    .select("id, lead_ref, name, email, phone, business_type, requirement, budget")
    .eq("id", leadId)
    .single<LeadRow>();
  if (leadErr || !lead) throw new Error(`lead not found: ${leadErr?.message ?? "unknown"}`);

  const { data: prompt } = await supabase
    .from("app_settings")
    .select("value")
    .eq("key", "llm_system_prompt")
    .single<{ value: string }>();
  const systemPrompt = prompt?.value ?? DEFAULT_PROMPT;

  const { data: members } = await supabase
    .from("team_members")
    .select("email, role")
    .eq("notify_on_new_lead", true);
  const teamHints = (members ?? []).map((m: any) => m.email).join(", ");

  const t0 = Date.now();
  const { result, tokens } = await classifyWithGemini(systemPrompt, lead, teamHints);
  const duration = Date.now() - t0;

  await sendCustomerEmail(lead, result);
  await sendTeamNotification(lead, result);

  await supabase
    .from("leads")
    .update({
      classification: result.classification,
      classification_reasoning: result.reasoning,
      generated_email_subject: result.customer_email_subject,
      generated_email: result.customer_email_body,
      composite_score: clampInt(result.composite_score, 0, 100),
      conversion_probability: clampInt(result.conversion_probability, 0, 100),
      industry_avg_probability: clampInt(result.industry_avg_probability, 0, 100),
      predicted_close_days: clampInt(result.predicted_close_days, 1, 365),
      best_contact_window: result.best_contact_window,
      channel_mix: result.channel_mix,
      deal_size_estimate: result.deal_size_estimate,
      confidence_pct: clampNum(result.confidence_pct, 0, 100),
      risk_flags: result.risk_flags ?? [],
      positive_signals: result.positive_signals ?? [],
      recommended_owner: result.recommended_owner,
      score_breakdown: result.score_breakdown ?? [],
      website_url: result.website_url,
      location: result.location,
      model_used: GEMINI_MODEL,
      processing_duration_ms: duration,
      tokens_used: tokens,
      processing_status: "processed",
      processed_at: new Date().toISOString(),
      processing_error: null,
    })
    .eq("id", leadId);
}

function clampInt(n: any, min: number, max: number): number | null {
  const v = Number(n);
  if (!Number.isFinite(v)) return null;
  return Math.min(max, Math.max(min, Math.round(v)));
}
function clampNum(n: any, min: number, max: number): number | null {
  const v = Number(n);
  if (!Number.isFinite(v)) return null;
  return Math.min(max, Math.max(min, v));
}

async function classifyWithGemini(
  systemPrompt: string,
  lead: LeadRow,
  teamEmails: string,
): Promise<{ result: GeminiOutput; tokens: number | null }> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

  const userMessage = [
    "New inbound lead. Score, qualify, and draft outreach.",
    "",
    "Lead:",
    `- Name: ${lead.name}`,
    `- Email: ${lead.email}`,
    `- Phone: ${lead.phone ?? "(not provided)"}`,
    `- Business type: ${lead.business_type ?? "(unknown)"}`,
    `- Stated budget: ${lead.budget ?? "(unknown)"}`,
    `- Requirement: ${lead.requirement ?? "(none provided)"}`,
    "",
    teamEmails ? `Team owners available: ${teamEmails}` : "",
  ].filter(Boolean).join("\n");

  const body = {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents: [{ role: "user", parts: [{ text: userMessage }] }],
    generationConfig: {
      temperature: 0.55,
      responseMimeType: "application/json",
      responseSchema: {
        type: "object",
        properties: {
          classification: { type: "string", enum: ["hot", "warm", "cold"] },
          reasoning: { type: "string" },
          composite_score: { type: "integer" },
          conversion_probability: { type: "integer" },
          industry_avg_probability: { type: "integer" },
          predicted_close_days: { type: "integer" },
          best_contact_window: { type: "string" },
          channel_mix: { type: "string" },
          deal_size_estimate: { type: "string" },
          confidence_pct: { type: "number" },
          risk_flags: {
            type: "array",
            items: {
              type: "object",
              properties: {
                label: { type: "string" },
                severity: { type: "string", enum: ["low", "medium", "high"] },
              },
              required: ["label", "severity"],
            },
          },
          positive_signals: { type: "array", items: { type: "string" } },
          recommended_owner: { type: "string" },
          score_breakdown: {
            type: "array",
            items: {
              type: "object",
              properties: {
                signal: { type: "string" },
                weight: { type: "number" },
                score: { type: "number" },
                note: { type: "string" },
              },
              required: ["signal", "weight", "score", "note"],
            },
          },
          website_url: { type: "string" },
          location: { type: "string" },
          customer_email_subject: { type: "string" },
          customer_email_body: { type: "string" },
        },
        required: [
          "classification","reasoning","composite_score","conversion_probability",
          "industry_avg_probability","predicted_close_days","best_contact_window",
          "channel_mix","deal_size_estimate","confidence_pct","risk_flags",
          "positive_signals","recommended_owner","score_breakdown",
          "customer_email_subject","customer_email_body",
        ],
      },
    },
  };

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`Gemini error ${res.status}: ${txt.slice(0, 500)}`);
  }
  const json: any = await res.json();
  const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
  const tokens = json?.usageMetadata?.totalTokenCount ?? null;
  if (!text) throw new Error("Gemini returned no text");
  let parsed: GeminiOutput;
  try { parsed = JSON.parse(text); }
  catch { throw new Error(`Gemini returned non-JSON: ${text.slice(0, 200)}`); }
  if (!["hot", "warm", "cold"].includes(parsed.classification)) {
    throw new Error(`invalid classification: ${parsed.classification}`);
  }
  return { result: parsed, tokens };
}

function buildTransport() {
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_PORT === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
}

async function sendCustomerEmail(lead: LeadRow, result: GeminiOutput) {
  const transporter = buildTransport();
  await transporter.sendMail({
    from: SMTP_FROM,
    to: `${lead.name} <${lead.email}>`,
    subject: result.customer_email_subject,
    text: result.customer_email_body,
    html: htmlEscape(result.customer_email_body)
      .split("\n\n")
      .map((p) => `<p style="margin:0 0 1em 0">${p.replace(/\n/g, "<br>")}</p>`)
      .join(""),
  });
}

async function sendTeamNotification(lead: LeadRow, result: GeminiOutput) {
  const { data: members } = await supabase
    .from("team_members")
    .select("email")
    .eq("notify_on_new_lead", true);
  const recipients = (members ?? []).map((m) => m.email).filter(Boolean);
  if (recipients.length === 0) return;

  const detailUrl = ADMIN_BASE_URL
    ? `${ADMIN_BASE_URL}/admin/leads/${lead.id}`
    : "(set ADMIN_BASE_URL to enable links)";

  const transporter = buildTransport();
  const subject = `[${result.classification.toUpperCase()} ${result.composite_score}/100] ${lead.lead_ref ?? lead.name} — ${result.deal_size_estimate}`;
  const lines = [
    `Score: ${result.composite_score}/100  ·  Conv. prob: ${result.conversion_probability}%`,
    `Classification: ${result.classification.toUpperCase()}`,
    `Reasoning: ${result.reasoning}`,
    `Recommended owner: ${result.recommended_owner}`,
    "",
    `Lead: ${lead.name} <${lead.email}>`,
    `Phone: ${lead.phone ?? "(not provided)"}  ·  Best window: ${result.best_contact_window}`,
    `Business type: ${lead.business_type ?? "(unknown)"}`,
    `Budget: ${lead.budget ?? "(unknown)"}  ·  Estimated deal: ${result.deal_size_estimate}`,
    "",
    "Requirement:",
    lead.requirement ?? "(none provided)",
    "",
    "Positive signals:",
    ...(result.positive_signals ?? []).map((s) => `  • ${s}`),
    "",
    `Open in admin: ${detailUrl}`,
  ];
  await transporter.sendMail({
    from: SMTP_FROM,
    to: SMTP_FROM,
    bcc: recipients,
    subject,
    text: lines.join("\n"),
  });
}

function htmlEscape(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

const DEFAULT_PROMPT = `You are a B2B lead qualifier. Respond ONLY with valid JSON matching the requested schema.`;
