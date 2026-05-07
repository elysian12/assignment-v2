"use client";

import { useActionState, useId } from "react";
import {
  submitLead,
  type SubmitLeadState,
} from "@/app/actions/submit-lead";

const BUDGET_OPTIONS = [
  "Under ₹10,000/mo",
  "₹10,000 – ₹25,000/mo",
  "₹25,000 – ₹50,000/mo",
  "₹50,000 – ₹1,00,000/mo",
  "₹1,00,000+/mo",
];

const BUSINESS_TYPES = [
  "E-commerce",
  "SaaS",
  "Local services",
  "D2C brand",
  "Education",
  "Healthcare",
  "Other",
];

const initialState: SubmitLeadState = { status: "idle" };

export function LeadForm() {
  const [state, action, pending] = useActionState(submitLead, initialState);
  const formId = useId();

  if (state.status === "success") {
    return (
      <div className="surface p-8 sm:p-10 animate-fade-in-up">
        <div className="flex items-center gap-3 text-[var(--color-accent)]">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="size-6"
            strokeWidth="2.2"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4.5 12.75l6 6 9-13.5"
            />
          </svg>
          <span className="text-sm font-medium tracking-wide uppercase">
            Received
          </span>
        </div>
        <h3 className="mt-3 text-2xl font-semibold tracking-tight">
          Thanks — we&rsquo;ll be in touch shortly.
        </h3>
        <p className="mt-2 text-[var(--color-muted)] leading-relaxed">
          A personalized response is on its way to your inbox. In the
          meantime, our team has been notified and will follow up with next
          steps within one business day.
        </p>
      </div>
    );
  }

  const fieldError = (key: string) =>
    state.status === "error" ? state.fieldErrors?.[key] : undefined;

  return (
    <form
      action={action}
      id={formId}
      className="surface p-6 sm:p-8 space-y-5"
      noValidate
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field
          label="Full name"
          name="name"
          placeholder="Rahul Sharma"
          autoComplete="name"
          error={fieldError("name")}
          required
        />
        <Field
          label="Email"
          name="email"
          type="email"
          placeholder="rahul@company.com"
          autoComplete="email"
          error={fieldError("email")}
          required
        />
        <Field
          label="Phone"
          name="phone"
          type="tel"
          placeholder="9876543210"
          autoComplete="tel"
          error={fieldError("phone")}
        />
        <SelectField
          label="Business type"
          name="business_type"
          options={BUSINESS_TYPES}
          error={fieldError("business_type")}
          required
        />
      </div>

      <SelectField
        label="Monthly budget"
        name="budget"
        options={BUDGET_OPTIONS}
        error={fieldError("budget")}
        required
      />

      <TextareaField
        label="What do you need help with?"
        name="requirement"
        placeholder="e.g. We're an Instagram-first D2C brand looking to scale paid ads from 3L to 10L/month while keeping ROAS above 4x."
        rows={4}
        error={fieldError("requirement")}
        required
      />

      {state.status === "error" && !state.fieldErrors && (
        <p className="text-sm text-[var(--color-hot)]" role="alert">
          {state.error}
        </p>
      )}

      <div className="flex items-center justify-between gap-4 pt-1">
        <p className="text-xs text-[var(--color-muted)] leading-relaxed">
          By submitting, you agree to be contacted about your enquiry. We
          never share your details.
        </p>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-fg)] px-5 py-3 text-sm font-medium text-[var(--color-bg)] shadow-sm transition active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed hover:opacity-90"
        >
          {pending ? (
            <>
              <Spinner /> Sending…
            </>
          ) : (
            <>
              Get my proposal
              <ArrowRight />
            </>
          )}
        </button>
      </div>
    </form>
  );
}

function Field({
  label,
  name,
  type = "text",
  placeholder,
  autoComplete,
  required,
  error,
}: {
  label: string;
  name: string;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  required?: boolean;
  error?: string;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-[var(--color-fg)]">
        {label}
        {required && (
          <span className="text-[var(--color-muted)]"> *</span>
        )}
      </span>
      <input
        type={type}
        name={name}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
        aria-invalid={!!error}
        className="mt-1.5 block w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-input)] px-3.5 py-2.5 text-sm placeholder:text-[var(--color-muted)] focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[color-mix(in_oklch,var(--color-primary)_25%,transparent)]"
      />
      {error && (
        <span className="mt-1 block text-xs text-[var(--color-hot)]">
          {error}
        </span>
      )}
    </label>
  );
}

function SelectField({
  label,
  name,
  options,
  required,
  error,
}: {
  label: string;
  name: string;
  options: string[];
  required?: boolean;
  error?: string;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-[var(--color-fg)]">
        {label}
        {required && (
          <span className="text-[var(--color-muted)]"> *</span>
        )}
      </span>
      <select
        name={name}
        required={required}
        defaultValue=""
        aria-invalid={!!error}
        className="mt-1.5 block w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-input)] px-3.5 py-2.5 text-sm focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[color-mix(in_oklch,var(--color-primary)_25%,transparent)]"
      >
        <option value="" disabled>
          Select…
        </option>
        {options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
      {error && (
        <span className="mt-1 block text-xs text-[var(--color-hot)]">
          {error}
        </span>
      )}
    </label>
  );
}

function TextareaField({
  label,
  name,
  rows = 3,
  placeholder,
  required,
  error,
}: {
  label: string;
  name: string;
  rows?: number;
  placeholder?: string;
  required?: boolean;
  error?: string;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-[var(--color-fg)]">
        {label}
        {required && (
          <span className="text-[var(--color-muted)]"> *</span>
        )}
      </span>
      <textarea
        name={name}
        rows={rows}
        placeholder={placeholder}
        required={required}
        aria-invalid={!!error}
        className="mt-1.5 block w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-input)] px-3.5 py-2.5 text-sm placeholder:text-[var(--color-muted)] focus:border-[var(--color-primary)] focus:outline-none focus:ring-2 focus:ring-[color-mix(in_oklch,var(--color-primary)_25%,transparent)] resize-none"
      />
      {error && (
        <span className="mt-1 block text-xs text-[var(--color-hot)]">
          {error}
        </span>
      )}
    </label>
  );
}

function Spinner() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="size-4 animate-spin"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeWidth="2"
        strokeOpacity="0.3"
      />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ArrowRight() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="size-4"
      aria-hidden="true"
    >
      <path
        d="M5 12h14m-6-6 6 6-6 6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
