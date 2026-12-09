"use client";

import { useActionState } from "react";
import { handleRegistration, signUpWithGoogle } from "@/app/register/actions";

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
                ? "border-[#059669]/30 bg-[#059669]/10 text-[#059669]"
                : "border-[#a33b2a]/30 bg-[#a33b2a]/10 text-[#a33b2a]"
            }`}
          >
            {state.message}
          </div>
        )}

        <div className="flex flex-col gap-[4px]">
          <label
            htmlFor="name"
            className="font-mono text-[12px] leading-[16px] font-medium tracking-[0.6px] text-[#161719] uppercase"
          >
            FULL NAME
          </label>
          <input
            type="text"
            id="name"
            name="name"
            required
            autoComplete="name"
            placeholder="e.g. Varun Khare"
            className="w-full rounded-[4px] border border-[#dfdad0] bg-[#faf9f5] px-[15px] py-[12px] text-[14px] leading-[normal] text-[#161719] transition-colors placeholder:text-[#a8a29e] focus:border-[#244b5a] focus:ring-1 focus:ring-[#244b5a] focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-[4px]">
          <label
            htmlFor="email"
            className="font-mono text-[12px] leading-[16px] font-medium tracking-[0.6px] text-[#161719] uppercase"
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
            placeholder="e.g. rollno@iiitl.ac.in or personal email"
            className="w-full rounded-[4px] border border-[#dfdad0] bg-[#faf9f5] px-[15px] py-[12px] text-[14px] leading-[normal] text-[#161719] transition-colors placeholder:text-[#a8a29e] focus:border-[#244b5a] focus:ring-1 focus:ring-[#244b5a] focus:outline-none"
          />
          <p className="text-[11px] leading-[16.5px] text-[#6b6862]">
            Use your @iiitl.ac.in or personal email (we verify against batch records).
          </p>
        </div>

        <div className="flex flex-col gap-[4px]">
          <label
            htmlFor="password"
            className="font-mono text-[12px] leading-[16px] font-medium tracking-[0.6px] text-[#161719] uppercase"
          >
            PASSWORD
          </label>
          <input
            type="password"
            id="password"
            name="password"
            minLength={8}
            required
            autoComplete="new-password"
            placeholder="At least 8 characters"
            className="w-full rounded-[4px] border border-[#dfdad0] bg-[#faf9f5] px-[15px] py-[12px] text-[14px] leading-[normal] text-[#161719] transition-colors placeholder:text-[#a8a29e] focus:border-[#244b5a] focus:ring-1 focus:ring-[#244b5a] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-[12px] pt-[2px] pb-[10px] sm:grid-cols-2">
          <div className="flex flex-col gap-[4px]">
            <label
              htmlFor="branch"
              className="font-mono text-[12px] leading-[16px] font-medium tracking-[0.6px] text-[#161719] uppercase"
            >
              BRANCH
            </label>
            <div className="relative w-full">
              <select
                id="branch"
                name="branch"
                className="w-full cursor-pointer appearance-none rounded-[4px] border border-[#dfdad0] bg-[#faf9f5] py-[11px] pr-[34px] pl-[15px] text-[14px] leading-[20px] text-[#161719] transition-colors focus:border-[#244b5a] focus:ring-1 focus:ring-[#244b5a] focus:outline-none"
              >
                <option value="CSE">CSE (Computer Science)</option>
                <option value="IT">IT (Information Technology)</option>
                <option value="ECE">ECE (Electronics &amp; Communication)</option>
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
              className="font-mono text-[12px] leading-[16px] font-medium tracking-[0.6px] text-[#161719] uppercase"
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
              className="w-full [appearance:textfield] rounded-[4px] border border-[#dfdad0] bg-[#faf9f5] px-[15px] py-[11px] font-mono text-[14px] leading-[20px] text-[#161719] transition-colors placeholder:text-[#a8a29e] focus:border-[#244b5a] focus:ring-1 focus:ring-[#244b5a] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="inline-flex w-full cursor-pointer items-center justify-center gap-[8px] rounded-[4px] bg-[#a33b2a] px-[16px] py-[10px] text-[14px] leading-[20px] font-medium text-white drop-shadow-[0px_1px_1px_rgba(0,0,0,0.05)] transition-colors hover:bg-[#8c3224] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span>{isPending ? "Creating..." : "Create account"}</span>
          <span className="text-[12px] leading-[16px]" aria-hidden="true">
            →
          </span>
        </button>
      </div>

      <div className="flex items-center" aria-hidden="true">
        <div className="h-px flex-1 border-t border-[#dfdad0]" />
        <span className="bg-[#f6f4ee] px-[12px] font-mono text-[12px] leading-[16px] tracking-[0.6px] text-[#6b6862] uppercase">
          OR
        </span>
      </div>

      <button
        formAction={signUpWithGoogle}
        formNoValidate
        type="submit"
        className="inline-flex w-full cursor-pointer items-center justify-center gap-[12px] rounded-[4px] border border-[#dfdad0] bg-[#faf9f5] px-[17px] py-[11px] text-[14px] leading-[20px] font-medium text-[#161719] transition-colors hover:bg-[#edeae1]"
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
