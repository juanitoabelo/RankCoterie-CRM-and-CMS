"use client";

import { useState } from "react";
import { adminLogin } from "./actions";

export function LoginForm({ error }: { error?: string | null }) {
  const [pending, setPending] = useState(false);

  return (
    <form
      action={adminLogin}
      onSubmit={() => setPending(true)}
      aria-busy={pending}
      className="mt-4 space-y-3"
    >
      {error && (
        <p role="alert" className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-sm text-[#B42318]">
          {error}
        </p>
      )}
      <div>
        <label htmlFor="email" className="block text-sm font-semibold text-[#0A192F]">
          Email or username
        </label>
        <input
          id="email"
          name="email"
          type="text"
          required
          autoFocus
          autoComplete="username"
          disabled={pending}
          className="mt-2 w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-3 text-sm text-[#0A192F] outline-none transition placeholder:text-[#94A3B8] focus:border-[#0090FF] focus:ring-4 focus:ring-[#0090FF]/10 disabled:bg-[#F8FAFC]"
        />
      </div>
      <div>
        <label htmlFor="password" className="block text-sm font-semibold text-[#0A192F]">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          disabled={pending}
          className="mt-2 w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-3 text-sm text-[#0A192F] outline-none transition focus:border-[#0090FF] focus:ring-4 focus:ring-[#0090FF]/10 disabled:bg-[#F8FAFC]"
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF8A00] px-4 py-3 text-sm font-bold text-[#0A192F] transition-colors hover:bg-[#E87900] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0090FF]/25 disabled:cursor-wait disabled:opacity-70"
      >
        {pending && (
          <span
            aria-hidden
            className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
          />
        )}
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
