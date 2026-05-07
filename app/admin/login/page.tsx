import Link from "next/link";
import { LoginForm } from "./LoginForm";

export const metadata = {
  title: "Sign in — Lumen Admin",
};

export default async function LoginPage(props: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await props.searchParams;
  return (
    <main className="relative flex-1 flex items-center justify-center py-16">
      <div className="pointer-events-none absolute inset-0 bg-spotlight" />
      <div className="relative w-full max-w-sm">
        <div className="text-center mb-7">
          <Link href="/" className="inline-flex items-center gap-2">
            <Logo />
            <span className="text-base font-semibold tracking-tight">
              Lumen
            </span>
          </Link>
          <h1 className="mt-6 text-2xl font-semibold tracking-tight">
            Welcome back
          </h1>
          <p className="mt-1 text-sm text-[var(--color-muted)]">
            Sign in to access the admin panel.
          </p>
        </div>
        <LoginForm redirectTo={next ?? "/admin"} />
        <p className="mt-6 text-center text-xs text-[var(--color-muted)]">
          Need access? Ask an existing admin to invite you.
        </p>
      </div>
    </main>
  );
}

function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="size-7" aria-hidden="true">
      <defs>
        <linearGradient id="lumen-login-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="oklch(0.72 0.18 276)" />
          <stop offset="100%" stopColor="oklch(0.74 0.16 165)" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill="url(#lumen-login-g)" />
      <path d="M9 22V10h2.6v9.6H19V22H9Z" fill="white" opacity="0.95" />
    </svg>
  );
}
