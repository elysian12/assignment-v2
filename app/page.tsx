import Link from "next/link";
import { LeadForm } from "./(marketing)/_components/LeadForm";

export default function Home() {
  return (
    <main className="relative flex-1">
      <div className="pointer-events-none absolute inset-0 bg-spotlight" />
      <div className="pointer-events-none absolute inset-0 bg-grid" />

      <header className="relative container-page flex items-center justify-between py-6">
        <div className="flex items-center gap-2.5">
          <Logo />
          <span className="text-base font-semibold tracking-tight">
            Lumen
          </span>
        </div>
        <nav className="flex items-center gap-6 text-sm">
          <Link
            href="#how"
            className="text-[var(--color-muted)] hover:text-[var(--color-fg)] transition"
          >
            How it works
          </Link>
          <Link
            href="/admin/login"
            className="text-[var(--color-muted)] hover:text-[var(--color-fg)] transition"
          >
            Sign in
          </Link>
        </nav>
      </header>

      <section className="relative container-page pt-12 sm:pt-20 pb-24">
        <div className="grid lg:grid-cols-[1.05fr_0.95fr] gap-12 lg:gap-16 items-start">
          <div className="animate-fade-in-up">
            <span className="chip">
              <span className="inline-block size-1.5 rounded-full bg-[var(--color-accent)]" />
              AI-qualified leads, on autopilot
            </span>
            <h1 className="mt-5 text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight leading-[1.05]">
              Every inbound lead,
              <br />
              <span className="text-[var(--color-muted)]">
                instantly understood.
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-[var(--color-muted)]">
              The moment a prospect submits the form, Lumen scores their
              intent, drafts a personalized reply, and pings your team — all
              before they&rsquo;ve closed the tab.
            </p>

            <ul className="mt-8 space-y-3">
              {[
                "Hot / warm / cold scoring with reasoning",
                "Personalized first reply, sent within seconds",
                "Live admin dashboard for filters, search, and re-runs",
              ].map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-3 text-[var(--color-fg)]"
                >
                  <span className="mt-0.5 inline-flex size-5 items-center justify-center rounded-full bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      className="size-3"
                      strokeWidth="3"
                    >
                      <path
                        d="M4.5 12.75l6 6 9-13.5"
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                  <span className="text-sm leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>

            <div
              id="how"
              className="mt-12 grid grid-cols-3 gap-3 sm:gap-4 max-w-xl"
            >
              {STEPS.map((step, idx) => (
                <div key={step.title} className="surface p-4">
                  <div className="text-xs font-mono text-[var(--color-muted)]">
                    0{idx + 1}
                  </div>
                  <div className="mt-2 text-sm font-medium">{step.title}</div>
                  <div className="mt-1 text-xs text-[var(--color-muted)] leading-relaxed">
                    {step.desc}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:sticky lg:top-8 animate-fade-in-up [animation-delay:120ms]">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-medium text-[var(--color-muted)]">
                Tell us about your project
              </h2>
              <span className="text-xs text-[var(--color-muted)]">
                ~ 30 seconds
              </span>
            </div>
            <LeadForm />
          </div>
        </div>
      </section>

      <footer className="relative container-page border-t border-[var(--color-border)] py-8 flex items-center justify-between text-xs text-[var(--color-muted)]">
        <span>© {new Date().getFullYear()} Lumen — All rights reserved.</span>
        <Link
          href="/admin/login"
          className="hover:text-[var(--color-fg)] transition"
        >
          Team login →
        </Link>
      </footer>
    </main>
  );
}

const STEPS = [
  {
    title: "You submit",
    desc: "We capture every detail and acknowledge instantly.",
  },
  {
    title: "AI qualifies",
    desc: "Gemini scores intent and drafts a tailored reply.",
  },
  {
    title: "Team responds",
    desc: "We reach out the same day with next steps.",
  },
];

function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="size-7" aria-hidden="true">
      <defs>
        <linearGradient id="lumen-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="oklch(0.72 0.18 276)" />
          <stop offset="100%" stopColor="oklch(0.74 0.16 165)" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill="url(#lumen-g)" />
      <path
        d="M9 22V10h2.6v9.6H19V22H9Z"
        fill="white"
        opacity="0.95"
      />
    </svg>
  );
}
