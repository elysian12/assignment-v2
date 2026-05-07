import { createClient } from "@/lib/supabase/server";
import type { TeamMember } from "@/lib/types";
import { TeamManager } from "./TeamManager";

export const dynamic = "force-dynamic";

export default async function TeamSettingsPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("team_members")
    .select("*")
    .order("created_at", { ascending: true });

  const members = (data ?? []) as TeamMember[];

  return (
    <div className="flex-1 p-6 sm:p-10 max-w-3xl">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Team</h1>
        <p className="mt-1 text-sm text-[var(--color-muted)]">
          Add admins who can sign in and receive new-lead notifications.
          Invitees get a Supabase invite email to set their password.
        </p>
      </header>

      <TeamManager members={members} />
    </div>
  );
}
