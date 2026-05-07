"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function reprocessLead(
  leadId: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!leadId) return { ok: false, error: "Missing lead id" };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Unauthorized" };

  const fnUrl = process.env.SUPABASE_PROCESS_LEAD_FN_URL;
  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!fnUrl || !serviceRole) {
    return {
      ok: false,
      error:
        "Server is missing SUPABASE_PROCESS_LEAD_FN_URL or SUPABASE_SERVICE_ROLE_KEY.",
    };
  }

  // Reset the row so the function picks up cleanly.
  await supabase
    .from("leads")
    .update({
      processing_status: "pending",
      processing_error: null,
    })
    .eq("id", leadId);

  const res = await fetch(fnUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${serviceRole}`,
    },
    body: JSON.stringify({
      type: "INSERT",
      table: "leads",
      record: { id: leadId },
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    return {
      ok: false,
      error: `Edge function returned ${res.status}: ${text.slice(0, 200)}`,
    };
  }

  revalidatePath(`/admin/leads/${leadId}`);
  revalidatePath("/admin/leads");
  revalidatePath("/admin");
  return { ok: true };
}
