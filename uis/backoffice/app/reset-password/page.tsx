"use client";

import Link from "next/link";
import { FormEvent, Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";

export default function ResetPasswordPage() {
  return <Suspense fallback={<main className="p-10 text-center">Loading reset form…</main>}><ResetPasswordForm /></Suspense>;
}

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [complete, setComplete] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (!token) {
      setError("This reset link is missing its token. Request a new one.");
      return;
    }
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, new_password: password }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(payload?.detail ?? "Could not reset password. The link may have expired.");
      setComplete(true);
      setMessage(payload?.message ?? "Your password has been reset.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not reset password.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy font-bold text-white">▦</span><div><p className="font-extrabold tracking-[0.12em]">TRACKFLOW</p><p className="text-xs text-slate-400">Operations workspace</p></div></div>
        <h1 className="mt-8 text-2xl font-extrabold tracking-tight">Set a new password</h1>
        <p className="mt-2 text-sm text-slate-500">Choose a new password with at least 8 characters.</p>
        {message && <p role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
        {error && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {!token && <p className="mt-5 text-sm text-red-700">The reset link is invalid or incomplete.</p>}
        {!complete && token && <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div><label htmlFor="password" className="block text-sm font-bold text-slate-700">New password</label><input id="password" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1.5 block w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-navy focus:ring-2 focus:ring-navy/10" /></div>
          <div><label htmlFor="confirm-password" className="block text-sm font-bold text-slate-700">Confirm new password</label><input id="confirm-password" type="password" required minLength={8} autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="mt-1.5 block w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none focus:border-navy focus:ring-2 focus:ring-navy/10" /></div>
          <button type="submit" disabled={submitting} className="focus-ring w-full rounded-xl bg-navy px-5 py-3 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50">{submitting ? "Updating…" : "Update password"}</button>
        </form>}
        <p className="mt-6 text-center text-sm text-slate-500"><Link href="/login" className="font-bold text-navy underline underline-offset-2">Back to sign in</Link></p>
      </section>
    </main>
  );
}