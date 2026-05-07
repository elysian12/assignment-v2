import { createClient } from "@/lib/supabase/server";
import { PromptForm } from "./PromptForm";

export const dynamic = "force-dynamic";

export default async function PromptSettingsPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("app_settings")
    .select("value, updated_at")
    .eq("key", "llm_system_prompt")
    .single<{ value: string; updated_at: string }>();

  return (
    <div className="flex-1 p-6 sm:p-10 max-w-3xl">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">
          LLM System Prompt
        </h1>
        <p className="mt-1 text-sm text-[var(--color-muted)]">
          This prompt steers Gemini when it classifies leads and drafts
          customer emails. The Edge Function reads it on every run.
        </p>
        {data?.updated_at && (
          <p className="mt-2 text-xs text-[var(--color-muted)]">
            Last updated {new Date(data.updated_at).toLocaleString()}
          </p>
        )}
      </header>

      <PromptForm initialValue={data?.value ?? ""} />
    </div>
  );
}
