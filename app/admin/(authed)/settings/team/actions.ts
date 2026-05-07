"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { inviteInput } from "@/lib/validation";

export type InviteState =
  | { status: "idle" }
  | { status: "success"; email: string }
  | { status: "error"; error: string };

async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");
  return user;
}

export async function inviteTeamMember(
  _prev: InviteState,
  formData: FormData,
): Promise<InviteState> {
  try {
    await requireAdmin();
  } catch {
    return { status: "error", error: "Unauthorized" };
  }

  const parsed = inviteInput.safeParse({
    email: formData.get("email"),
    notify_on_new_lead: formData.get("notify_on_new_lead") === "on",
  });
  if (!parsed.success) {
    return {
      status: "error",
      error: parsed.error.issues[0]?.message ?? "Invalid email",
    };
  }

  let admin;
  try {
    admin = createAdminClient();
  } catch (err) {
    return {
      status: "error",
      error:
        err instanceof Error
          ? err.message
          : "Service role key not configured on the server.",
    };
  }

  const { data: existing } = await admin
    .from("team_members")
    .select("id")
    .eq("email", parsed.data.email)
    .maybeSingle();
  if (existing) {
    return { status: "error", error: "That email is already on the team." };
  }

  const { data: invited, error: inviteErr } =
    await admin.auth.admin.inviteUserByEmail(parsed.data.email);

  if (inviteErr || !invited?.user) {
    return {
      status: "error",
      error: inviteErr?.message ?? "Could not send invitation.",
    };
  }

  const { error: insertErr } = await admin.from("team_members").insert({
    user_id: invited.user.id,
    email: parsed.data.email,
    role: "admin",
    notify_on_new_lead: parsed.data.notify_on_new_lead,
  });
  if (insertErr) {
    return { status: "error", error: insertErr.message };
  }

  revalidatePath("/admin/settings/team");
  return { status: "success", email: parsed.data.email };
}

export async function removeTeamMember(id: string) {
  await requireAdmin();
  const admin = createAdminClient();

  const { data: member } = await admin
    .from("team_members")
    .select("user_id")
    .eq("id", id)
    .maybeSingle<{ user_id: string | null }>();

  await admin.from("team_members").delete().eq("id", id);
  if (member?.user_id) {
    await admin.auth.admin.deleteUser(member.user_id).catch(() => {});
  }

  revalidatePath("/admin/settings/team");
}

export async function toggleNotify(id: string, value: boolean) {
  await requireAdmin();
  const admin = createAdminClient();
  await admin
    .from("team_members")
    .update({ notify_on_new_lead: value })
    .eq("id", id);
  revalidatePath("/admin/settings/team");
}
