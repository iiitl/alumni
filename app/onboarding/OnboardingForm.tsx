"use client";

import { useActionState, useMemo, useState } from "react";
import { completeOnboarding } from "@/app/onboarding/actions";
import { BRANCHES } from "@/lib/branches";
import { inferIdentityFromEmailOrRoll } from "@/lib/iiitl-identity";

export default function OnboardingForm({
  email,
  initialBranch,
  initialGradYear,
  initialRollNumber,
}: {
  email: string;
  initialBranch: string | null;
  initialGradYear: number | null;
  initialRollNumber: string | null;
}) {
  const [state, formAction, isPending] = useActionState(completeOnboarding, null);
  const emailDetected = useMemo(() => inferIdentityFromEmailOrRoll({ email }), [email]);

  const [mode, setMode] = useState<"roll" | "manual" | "faculty">(
    emailDetected.verified ? "roll" : "roll"
  );
  const [rollNumber, setRollNumber] = useState(initialRollNumber ?? "");
  const rollDetected = useMemo(
    () => inferIdentityFromEmailOrRoll({ email, rollNumber }),
    [email, rollNumber]
  );

  return (
    <form action={formAction} className="space-y-5">
      {state?.message && (
        <div
          role={state.success ? "status" : "alert"}
          className="rounded-[4px] border border-accent/30 bg-accent/10 p-3 text-sm text-accent"
        >
          {state.message}
        </div>
      )}

      {emailDetected.verified ? (
        <div className="rounded-[4px] border border-status-active/30 bg-status-active/10 p-4 text-sm text-status-active">
          Your institute email (<strong>{email}</strong>) identifies your cohort as{" "}
          <strong>
            {emailDetected.memberRole === "student" ? "Current Student" : "Alumni"}
          </strong>{" "}
          ({emailDetected.branch ?? emailDetected.degree}, joined {emailDetected.joiningYear}, batch
          of {emailDetected.graduationYear}).
          {emailDetected.memberRole === "student" &&
            " An administrator will verify your student status when you claim your directory profile."}
          <input type="hidden" name="mode" value="roll" />
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: "roll", label: "Use Roll Number" },
                { id: "faculty", label: "I am Faculty" },
                { id: "manual", label: "No Roll Number" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMode(opt.id)}
                className={`cursor-pointer rounded-[4px] border px-3 py-1.5 font-mono text-xs uppercase transition-colors ${
                  mode === opt.id
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-surface text-foreground hover:border-foreground"
                }`}
              >
                {opt.label}
              </button>
            ))}
            <input type="hidden" name="mode" value={mode} />
          </div>

          {mode === "roll" && (
            <div className="space-y-2">
              <label
                htmlFor="onboarding-roll"
                className="block font-mono text-xs font-medium tracking-[0.6px] text-foreground uppercase"
              >
                IIITL ROLL NUMBER
              </label>
              <input
                id="onboarding-roll"
                name="rollNumber"
                type="text"
                required
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                placeholder="e.g. LCI2023012 or LCS2020004"
                className="w-full rounded-[4px] border border-border bg-background px-3 py-2.5 font-mono text-sm uppercase focus:border-brand focus:outline-none"
              />
              <p className="text-xs text-muted">
                Prefixes: LCS (CSE), LIT (IT), LCI (CSAI), LCB (CSB), followed by joining year.
              </p>
              {rollDetected.verified && (
                <p className="rounded-[4px] border border-status-active/30 bg-status-active/10 px-3 py-2 text-xs text-status-active">
                  Matched:{" "}
                  <strong>
                    {rollDetected.memberRole === "student" ? "Current Student" : "Alumni"}
                  </strong>{" "}
                  · {rollDetected.branch ?? rollDetected.degree} · Joined {rollDetected.joiningYear}{" "}
                  (Batch {rollDetected.graduationYear})
                </p>
              )}
            </div>
          )}

          {mode === "faculty" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="onboarding-dept"
                  className="block font-mono text-xs font-medium tracking-[0.6px] text-foreground uppercase"
                >
                  DEPARTMENT
                </label>
                <input
                  id="onboarding-dept"
                  name="department"
                  type="text"
                  required
                  placeholder="e.g. Computer Science"
                  className="mt-1 w-full rounded-[4px] border border-border bg-background px-3 py-2.5 text-sm focus:border-brand focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="onboarding-desig"
                  className="block font-mono text-xs font-medium tracking-[0.6px] text-foreground uppercase"
                >
                  DESIGNATION
                </label>
                <input
                  id="onboarding-desig"
                  name="designation"
                  type="text"
                  placeholder="e.g. Associate Professor"
                  className="mt-1 w-full rounded-[4px] border border-border bg-background px-3 py-2.5 text-sm focus:border-brand focus:outline-none"
                />
              </div>
            </div>
          )}

          {mode === "manual" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="onboarding-branch"
                  className="block font-mono text-xs font-medium tracking-[0.6px] text-foreground uppercase"
                >
                  BRANCH
                </label>
                <select
                  id="onboarding-branch"
                  name="branch"
                  defaultValue={initialBranch ?? "CSE"}
                  className="mt-1 w-full rounded-[4px] border border-border bg-background px-3 py-2.5 text-sm focus:border-brand focus:outline-none"
                >
                  {BRANCHES.map((b) => (
                    <option key={b.value} value={b.value}>
                      {b.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="onboarding-grad"
                  className="block font-mono text-xs font-medium tracking-[0.6px] text-foreground uppercase"
                >
                  GRADUATION YEAR
                </label>
                <input
                  id="onboarding-grad"
                  name="graduationYear"
                  type="number"
                  required
                  defaultValue={initialGradYear ?? ""}
                  placeholder="e.g. 2024"
                  className="mt-1 w-full rounded-[4px] border border-border bg-background px-3 py-2.5 font-mono text-sm focus:border-brand focus:outline-none"
                />
              </div>
            </div>
          )}
        </>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="onboarding-company"
            className="block font-mono text-xs font-medium tracking-[0.6px] text-foreground uppercase"
          >
            ORGANIZATION / LAB (OPTIONAL)
          </label>
          <input
            id="onboarding-company"
            name="company"
            type="text"
            placeholder="e.g. IIIT Lucknow / Google"
            className="mt-1 w-full rounded-[4px] border border-border bg-background px-3 py-2.5 text-sm focus:border-brand focus:outline-none"
          />
        </div>
        <div>
          <label
            htmlFor="onboarding-city"
            className="block font-mono text-xs font-medium tracking-[0.6px] text-foreground uppercase"
          >
            CURRENT CITY (OPTIONAL)
          </label>
          <input
            id="onboarding-city"
            name="city"
            type="text"
            placeholder="e.g. Bengaluru"
            className="mt-1 w-full rounded-[4px] border border-border bg-background px-3 py-2.5 text-sm focus:border-brand focus:outline-none"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex w-full cursor-pointer items-center justify-center rounded-[4px] bg-accent px-5 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {isPending ? "Saving..." : "Continue to Dashboard →"}
      </button>
    </form>
  );
}
