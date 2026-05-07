"use client";

import { useActionState, useTransition } from "react";
import {
  inviteTeamMember,
  removeTeamMember,
  toggleNotify,
  type InviteState,
} from "./actions";
import type { TeamMember } from "@/lib/types";

const initial: InviteState = { status: "idle" };

export function TeamManager({ members }: { members: TeamMember[] }) {
  const [state, action, pending] = useActionState(inviteTeamMember, initial);
  const [removing, startRemove] = useTransition();
  const [toggling, startToggle] = useTransition();

  return (
    <div className="space-y-6">
      <form action={action} className="surface p-5">
        <h2 className="text-sm font-semibold mb-3">Invite a teammate</h2>
        <div className="flex flex-col sm:flex-row gap-2 items-stretch">
          <input
            name="email"
            type="email"
            placeholder="teammate@company.com"
            required
            className="flex-1 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-input)] px-3.5 py-2.5 text-sm focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[color-mix(in_oklch,var(--color-primary)_25%,transparent)]"
          />
          <label className="inline-flex items-center gap-2 text-sm text-[var(--color-muted)]">
            <input
              type="checkbox"
              name="notify_on_new_lead"
              defaultChecked
              className="size-4 accent-[var(--color-primary)]"
            />
            Notify on new leads
          </label>
          <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-fg)] px-5 py-2.5 text-sm font-medium text-[var(--color-bg)] transition hover:opacity-90 disabled:opacity-60"
          >
            {pending ? "Inviting…" : "Send invite"}
          </button>
        </div>
        {state.status === "success" && (
          <p className="mt-2 text-xs text-[var(--color-accent)]">
            Invite sent to {state.email}. They&rsquo;ll get an email to set
            their password.
          </p>
        )}
        {state.status === "error" && (
          <p className="mt-2 text-xs text-[var(--color-hot)]">{state.error}</p>
        )}
      </form>

      <div className="surface overflow-hidden">
        <div className="px-5 py-3 border-b border-[var(--color-border)] flex items-center justify-between">
          <h2 className="text-sm font-semibold">
            {members.length} member{members.length === 1 ? "" : "s"}
          </h2>
        </div>
        {members.length === 0 ? (
          <div className="p-8 text-center text-sm text-[var(--color-muted)]">
            No team members yet. Invite the first one above.
          </div>
        ) : (
          <ul className="divide-y divide-[var(--color-border)]">
            {members.map((m) => (
              <li
                key={m.id}
                className={`flex items-center justify-between gap-4 px-5 py-3 ${
                  removing || toggling ? "opacity-70" : ""
                }`}
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">
                    {m.email}
                  </div>
                  <div className="text-xs text-[var(--color-muted)]">
                    {m.role} · joined {new Date(m.created_at).toLocaleDateString()}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <label className="inline-flex items-center gap-2 text-xs text-[var(--color-muted)]">
                    <input
                      type="checkbox"
                      defaultChecked={m.notify_on_new_lead}
                      onChange={(e) => {
                        const checked = e.currentTarget.checked;
                        startToggle(async () => {
                          await toggleNotify(m.id, checked);
                        });
                      }}
                      className="size-4 accent-[var(--color-primary)]"
                    />
                    Notify
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        !confirm(
                          `Remove ${m.email} from the team? They'll lose admin access.`,
                        )
                      )
                        return;
                      startRemove(async () => {
                        await removeTeamMember(m.id);
                      });
                    }}
                    className="text-xs text-[var(--color-muted)] hover:text-[var(--color-hot)] transition"
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
