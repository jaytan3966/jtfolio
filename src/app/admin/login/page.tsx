"use client";
import { useActionState } from "react";
import { loginAction, type LoginState } from "./actions";

const input =
  "h-11 w-full rounded-lg border border-rule-strong bg-bg px-3 text-[15px] text-ink outline-none transition-colors focus:border-ink";

export default function AdminLoginPage() {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(loginAction, undefined);

  return (
    <main className="flex min-h-screen items-center justify-center p-4 text-ink">
      <div className="w-full max-w-sm rounded-xl border border-rule bg-card p-7 shadow-card">
        <div className="flex items-center gap-2.5 font-mono text-[13px] text-muted">
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-[2px] bg-ok-bar" />
          jt / admin
        </div>
        <h1 className="mt-5 text-2xl font-semibold tracking-[-0.02em]">Sign in</h1>
        <p className="mt-1 text-sm text-muted">Edit the content on your site.</p>

        <form action={formAction} className="mt-6 flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-[13px] font-medium text-muted">
            Username
            <input name="username" type="text" autoComplete="username" required className={input} />
          </label>
          <label className="flex flex-col gap-1.5 text-[13px] font-medium text-muted">
            Password
            <input name="password" type="password" autoComplete="current-password" required className={input} />
          </label>
          {state?.error && (
            <p role="alert" className="text-sm text-danger">
              {state.error}
            </p>
          )}
          <button
            type="submit"
            disabled={pending}
            className="mt-1 h-11 rounded-lg bg-ink text-sm font-medium text-on-ink disabled:opacity-50"
          >
            {pending ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    </main>
  );
}
