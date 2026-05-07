"use server";

import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { leadInput } from "@/lib/validation";

export type SubmitLeadState =
  | { status: "idle" }
  | { status: "success"; id: string }
  | { status: "error"; error: string; fieldErrors?: Record<string, string> };

// Public-facing form: always insert as anon, regardless of any admin cookies
// in the same browser. This sidesteps RLS edge cases tied to the SSR client.
function publicClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

export async function submitLead(
  _prev: SubmitLeadState,
  formData: FormData,
): Promise<SubmitLeadState> {
  const raw = {
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    business_type: formData.get("business_type"),
    requirement: formData.get("requirement"),
    budget: formData.get("budget"),
  };

  const parsed = leadInput.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const k = issue.path[0];
      if (typeof k === "string" && !fieldErrors[k]) {
        fieldErrors[k] = issue.message;
      }
    }
    return {
      status: "error",
      error: "Please fix the highlighted fields.",
      fieldErrors,
    };
  }

  const supabase = publicClient();
  // Anon role has no SELECT policy on leads, so we cannot use .select() after
  // .insert() — that would trigger a SELECT-back that RLS rejects with 42501.
  const { error } = await supabase.from("leads").insert(parsed.data);

  if (error) {
    console.error("[submitLead] insert failed:", error);
    return {
      status: "error",
      error:
        process.env.NODE_ENV === "development"
          ? `[dev] ${error.code ?? ""} ${error.message}`
          : "We couldn't save your details. Please try again in a moment, or email us directly.",
    };
  }

  return { status: "success", id: "ok" };
}
