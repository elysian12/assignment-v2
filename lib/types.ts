export type Classification = "hot" | "warm" | "cold";

export type ProcessingStatus =
  | "pending"
  | "processing"
  | "processed"
  | "failed";

export interface RiskFlag {
  label: string;
  severity: "low" | "medium" | "high";
}

export interface ScoreBreakdownRow {
  signal: string;
  weight: number;
  score: number;
  note: string;
}

export interface Lead {
  id: string;
  lead_ref: string;
  created_at: string;
  name: string;
  email: string;
  phone: string | null;
  business_type: string | null;
  requirement: string | null;
  budget: string | null;
  classification: Classification | null;
  classification_reasoning: string | null;
  generated_email_subject: string | null;
  generated_email: string | null;
  processing_status: ProcessingStatus;
  processing_error: string | null;
  processed_at: string | null;
  // Rich scoring (populated by Edge Function on processing)
  composite_score: number | null;
  conversion_probability: number | null;
  industry_avg_probability: number | null;
  predicted_close_days: number | null;
  best_contact_window: string | null;
  channel_mix: string | null;
  deal_size_estimate: string | null;
  confidence_pct: number | null;
  risk_flags: RiskFlag[] | null;
  positive_signals: string[] | null;
  recommended_owner: string | null;
  score_breakdown: ScoreBreakdownRow[] | null;
  website_url: string | null;
  website_da: number | null;
  location: string | null;
  model_used: string | null;
  processing_duration_ms: number | null;
  tokens_used: number | null;
}

export interface TeamMember {
  id: string;
  user_id: string | null;
  email: string;
  role: string;
  notify_on_new_lead: boolean;
  created_at: string;
}

export interface AppSetting {
  key: string;
  value: string;
  updated_at: string;
  updated_by: string | null;
}
