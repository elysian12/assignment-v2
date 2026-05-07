import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "./actions";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    // Login page has its own layout via children short-circuit below.
    // Middleware handles the bulk of redirection; this is a safety net.
    redirect("/admin/login");
  }

  return (
    <div className="flex flex-1 min-h-full">
      <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-[var(--color-border)] bg-[var(--color-card)]">
        <div className="px-5 py-5 border-b border-[var(--color-border)]">
          <Link href="/admin" className="flex items-center gap-2">
            <Logo />
            <span className="text-sm font-semibold tracking-tight">
              Lumen Admin
            </span>
          </Link>
        </div>
        <nav className="flex-1 p-3 space-y-0.5 text-sm">
          <NavLink href="/admin">Dashboard</NavLink>
          <NavLink href="/admin/leads">Leads</NavLink>
          <div className="px-3 pt-5 pb-1 text-[11px] font-medium tracking-wider uppercase text-[var(--color-muted)]">
            Settings
          </div>
          <NavLink href="/admin/settings/prompt">LLM Prompt</NavLink>
          <NavLink href="/admin/settings/team">Team</NavLink>
        </nav>
        <div className="p-3 border-t border-[var(--color-border)]">
          <div className="px-3 pb-2">
            <div className="text-xs text-[var(--color-muted)]">Signed in as</div>
            <div className="text-sm font-medium truncate">{user.email}</div>
          </div>
          <form action={signOut}>
            <button
              type="submit"
              className="w-full text-left px-3 py-2 text-sm rounded-[var(--radius-sm)] hover:bg-[var(--color-subtle)] text-[var(--color-muted)] hover:text-[var(--color-fg)] transition"
            >
              Sign out →
            </button>
          </form>
        </div>
      </aside>
      <div className="flex-1 min-w-0 flex flex-col">{children}</div>
    </div>
  );
}

function NavLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="block px-3 py-2 rounded-[var(--radius-sm)] text-[var(--color-muted)] hover:bg-[var(--color-subtle)] hover:text-[var(--color-fg)] transition"
    >
      {children}
    </Link>
  );
}

function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="size-6" aria-hidden="true">
      <defs>
        <linearGradient id="lumen-admin-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="oklch(0.72 0.18 276)" />
          <stop offset="100%" stopColor="oklch(0.74 0.16 165)" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill="url(#lumen-admin-g)" />
      <path d="M9 22V10h2.6v9.6H19V22H9Z" fill="white" opacity="0.95" />
    </svg>
  );
}
