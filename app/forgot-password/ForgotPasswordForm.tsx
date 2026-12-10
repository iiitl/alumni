"use client";

import { useActionState } from "react";
import { requestPasswordReset } from "@/app/forgot-password/actions";

export default function ForgotPasswordForm() {
  const [state, formAction, isPending] = useActionState(requestPasswordReset, null);

  return (
    <form action={formAction} className="space-y-4">
      {state?.message && (
        <div
          role={state.success ? "status" : "alert"}
          className={`rounded-[4px] border p-3 text-sm ${
            state.success
              ? "border-status-active/30 bg-status-active/10 text-status-active"
              : "border-accent/30 bg-accent/10 text-accent"
          }`}
        >
          {state.message}
        </div>
      )}

      <div>
        <label
          htmlFor="reset-email"
          className="block font-mono text-xs font-medium tracking-[0.6px] text-foreground uppercase"
        >
          INSTITUTE OR VERIFIED PERSONAL EMAIL
        </label>
        <input
          id="reset-email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="e.g. lcs2020001@iiitl.ac.in or personal@example.com"
          className="mt-1.5 w-full rounded-[4px] border border-border bg-background px-3.5 py-2.5 text-sm focus:border-brand focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex w-full cursor-pointer items-center justify-center rounded-[4px] bg-brand px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
      >
        {isPending ? "Sending..." : "Send reset link →"}
      </button>
    </form>
  );
}
