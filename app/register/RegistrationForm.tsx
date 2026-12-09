"use client";

import { useActionState } from "react";
import { handleRegistration, signUpWithGoogle } from "@/app/register/actions";
import { BRANCHES } from "@/lib/branches";

export default function RegisterForm() {
  // useActionState takes your action and an initial state object
  const [state, formAction, isPending] = useActionState(handleRegistration, null);

  return (
    <form action={formAction} className="flex w-full flex-col gap-[24px]">
      <div className="flex flex-col gap-[14px]">
        {/* Display the message from the server action here! */}
        {state?.message && (
          <div
            role={state.success ? "status" : "alert"}
            className={`rounded-[4px] border p-[12px] text-[13px] leading-[19.5px] ${
              state.success
                ? "border-status-active/30 bg-status-active/10 text-status-active"
                : "border-accent/30 bg-accent/10 text-accent"
            }`}
          >
            {state.message}
          </div>
        )}

        <div className="flex flex-col gap-[4px]">
          <label
            htmlFor="name"
            className="font-mono text-[12px] leading-[16px] font-medium tracking-[0.6px] text-foreground uppercase"
          >
            FULL NAME
          </label>
          <input
            type="text"
            id="name"
            name="name"
            required
            maxLength={100}
            autoComplete="name"
            placeholder="e.g. Varun Khare"
            className="w-full rounded-[4px] border border-border bg-background px-[15px] py-[12px] text-[14px] leading-[normal] text-foreground transition-colors placeholder:text-muted/60 focus:border-brand focus:ring-1 focus:ring-brand focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-[4px]">
          <label
            htmlFor="email"
            className="font-mono text-[12px] leading-[16px] font-medium tracking-[0.6px] text-foreground uppercase"
          >
            IIITL EMAIL
          </label>
          <input
            type="email"
            id="email"
            name="email"
            required
            autoComplete="username"
            spellCheck={false}
            placeholder="e.g. rollno@iiitl.ac.in"
            className="w-full rounded-[4px] border border-border bg-background px-[15px] py-[12px] text-[14px] leading-[normal] text-foreground transition-colors placeholder:text-muted/60 focus:border-brand focus:ring-1 focus:ring-brand focus:outline-none"
          />
          <p className="text-[11px] leading-[16.5px] text-muted">
            Sign-up needs your @iiitl.ac.in email. Other addresses are not accepted.
          </p>
        </div>

        <div className="flex flex-col gap-[4px]">
          <label
            htmlFor="password"
            className="font-mono text-[12px] leading-[16px] font-medium tracking-[0.6px] text-foreground uppercase"
          >
            PASSWORD
          </label>
          <input
            type="password"
            id="password"
            name="password"
            minLength={8}
            maxLength={72}
            required
            autoComplete="new-password"
            placeholder="At least 8 characters"
            className="w-full rounded-[4px] border border-border bg-background px-[15px] py-[12px] text-[14px] leading-[normal] text-foreground transition-colors placeholder:text-muted/60 focus:border-brand focus:ring-1 focus:ring-brand focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-[12px] pt-[2px] pb-[10px] sm:grid-cols-2">
          <div className="flex flex-col gap-[4px]">
            <label
              htmlFor="branch"
              className="font-mono text-[12px] leading-[16px] font-medium tracking-[0.6px] text-foreground uppercase"
            >
              BRANCH
            </label>
            <div className="relative w-full">
              <select
                id="branch"
                name="branch"
                className="w-full cursor-pointer appearance-none rounded-[4px] border border-border bg-background py-[11px] pr-[34px] pl-[15px] text-[14px] leading-[20px] text-foreground transition-colors focus:border-brand focus:ring-1 focus:ring-brand focus:outline-none"
              >
                {BRANCHES.map((branch) => (
                  <option key={branch.value} value={branch.value}>
                    {branch.label}
                  </option>
                ))}
              </select>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-[10px]"
              >
                <img
                  src="/figma/register/21183.svg"
                  alt=""
                  width={14}
                  height={14}
                  className="size-[14px]"
                />
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-[4px]">
            <label
              htmlFor="graduationYear"
              className="font-mono text-[12px] leading-[16px] font-medium tracking-[0.6px] text-foreground uppercase"
            >
              GRADUATION YEAR
            </label>
            <input
              type="number"
              id="graduationYear"
              name="graduationYear"
              inputMode="numeric"
              required
              placeholder="e.g. 2024"
              className="w-full [appearance:textfield] rounded-[4px] border border-border bg-background px-[15px] py-[11px] font-mono text-[14px] leading-[20px] text-foreground transition-colors placeholder:text-muted/60 focus:border-brand focus:ring-1 focus:ring-brand focus:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="inline-flex w-full cursor-pointer items-center justify-center gap-[8px] rounded-[4px] bg-accent px-[16px] py-[10px] text-[14px] leading-[20px] font-medium text-white drop-shadow-button transition-colors hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span>{isPending ? "Creating..." : "Create account"}</span>
          <span className="text-[12px] leading-[16px]" aria-hidden="true">
            →
          </span>
        </button>
      </div>

      <div className="flex items-center" aria-hidden="true">
        <div className="h-px flex-1 border-t border-border" />
        <span className="bg-background px-[12px] font-mono text-[12px] leading-[16px] tracking-[0.6px] text-muted uppercase">
          OR
        </span>
      </div>

      <button
        formAction={signUpWithGoogle}
        formNoValidate
        type="submit"
        className="inline-flex w-full cursor-pointer items-center justify-center gap-[12px] rounded-[4px] border border-border bg-background px-[17px] py-[11px] text-[14px] leading-[20px] font-medium text-foreground transition-colors hover:bg-surface"
      >
        <img
          src="/figma/register/358b0.svg"
          alt=""
          width={18}
          height={18}
          className="size-[18px] shrink-0"
          aria-hidden="true"
        />
        <span>Sign up with Google</span>
      </button>
    </form>
  );
}
