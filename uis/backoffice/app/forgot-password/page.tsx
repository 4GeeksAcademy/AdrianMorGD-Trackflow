"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);
    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        throw new Error(payload?.detail ?? "Could not send the reset email. Please try again.");
      }
      const payload = (await response.json()) as { message?: string };
      setMessage(payload.message ?? "If this account exists, a reset link has been sent.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not send the reset email.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <Brand />
        <h1 className="mt-8 text-2xl font-extrabold tracking-tight">Forgot password?</h1>
        <p className="mt-2 text-sm text-slate-500">Enter the email on your account and we’ll send you a reset link.</p>
        {message && <p role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
        {error && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label htmlFor="email" className="block text-sm font-bold text-slate-700">Email</label>
            <input id="email" type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1.5 block w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-navy focus:ring-2 focus:ring-navy/10" placeholder="you@example.com" />
          </div>
          <button type="submit" disabled={submitting} className="focus-ring w-full rounded-xl bg-navy px-5 py-3 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50">
            {submitting ? "Sending…" : "Send reset link"}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500"><Link href="/login" className="font-bold text-navy underline underline-offset-2">Back to sign in</Link></p>
      </section>
    </main>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy font-bold text-white">▦</span>
      <div><p className="font-extrabold tracking-[0.12em]">TRACKFLOW</p><p className="text-xs text-slate-400">Operations workspace</p></div>
    </div>
  );
}