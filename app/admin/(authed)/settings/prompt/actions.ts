"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { promptInput } from "@/lib/validation";

export type UpdatePromptState =
  | { status: "idle" }
  | { status: "success" }
  | { status: "error"; error: string };

export async function updatePrompt(
  _prev: UpdatePromptState,
  formData: FormData,
): Promise<UpdatePromptState> {
  const parsed = promptInput.safeParse({ value: formData.get("value") });
  if (!parsed.success) {
    return {
      status: "error",
      error: parsed.error.issues[0]?.message ?? "Invalid prompt",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { status: "error", error: "Unauthorized" };

  const { error } = await supabase.from("app_settings").upsert({
    key: "llm_system_prompt",
    value: parsed.data.value,
    updated_at: new Date().toISOString(),
    updated_by: user.id,
  });

  if (error) return { status: "error", error: error.message };

  revalidatePath("/admin/settings/prompt");
  return { status: "success" };
}
