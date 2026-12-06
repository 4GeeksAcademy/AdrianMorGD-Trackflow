"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/auth-context";
import type { ApiError } from "@/lib/api-client";

export default function RegisterPage() {
  const { register } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setFieldErrors({});
    setSubmitting(true);

    try {
      await register({ email, password, name, phone, address });
      // On success the AuthContext logs in automatically and the
      // layout redirects to "/".
      window.location.href = "/";
    } catch (caught) {
      const apiErr = caught as ApiError;

      // Field-level validation errors (422 from FastAPI)
      if (apiErr.fieldErrors) {
        setFieldErrors(apiErr.fieldErrors);
      }

      // If we have field errors we show them inline instead of the
      // generic banner, but also set the summary for screen readers
      setError(
        apiErr.fieldErrors
          ? "Please review the fields below."
          : apiErr.detail || "Unable to create account. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  function fieldError(field: string): string | undefined {
    return fieldErrors[field];
  }

  const inputClass = (field: string) =>
    `mt-1.5 block w-full rounded-xl border px-4 py-3 text-sm outline-none transition focus:ring-2 ${
      fieldError(field)
        ? "border-red-400 focus:border-red-500 focus:ring-red-100"
        : "border-slate-300 focus:border-navy focus:ring-navy/10"
    }`;

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy font-bold text-white">
            ▦
          </span>
          <div>
            <p className="font-extrabold tracking-[0.12em]">TRACKFLOW</p>
            <p className="text-xs text-slate-400">Operations workspace</p>
          </div>
        </div>

        <h1 className="mt-8 text-2xl font-extrabold tracking-tight">
          Create account
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Register to access the operations panel.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          {/* Email */}
          <div>
            <label
              htmlFor="email"
              className="block text-sm font-bold text-slate-700"
            >
              Email <span className="text-red-500">*</span>
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass("email")}
              placeholder="you@example.com"
            />
            {fieldError("email") && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {fieldError("email")}
              </p>
            )}
          </div>

          {/* Password */}
          <div>
            <label
              htmlFor="password"
              className="block text-sm font-bold text-slate-700"
            >
              Password <span className="text-red-500">*</span>
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass("password")}
              placeholder="At least 8 characters"
            />
            {fieldError("password") && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {fieldError("password")}
              </p>
            )}
          </div>

          {/* Separator for optional profile fields */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-white px-3 text-xs font-semibold text-slate-400">
                Optional profile info
              </span>
            </div>
          </div>

          {/* Name */}
          <div>
            <label
              htmlFor="name"
              className="block text-sm font-bold text-slate-700"
            >
              Name
            </label>
            <input
              id="name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClass("name")}
              placeholder="Your full name"
            />
            {fieldError("name") && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {fieldError("name")}
              </p>
            )}
          </div>

          {/* Phone */}
          <div>
            <label
              htmlFor="phone"
              className="block text-sm font-bold text-slate-700"
            >
              Phone
            </label>
            <input
              id="phone"
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={inputClass("phone")}
              placeholder="+1-555-0100"
            />
            {fieldError("phone") && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {fieldError("phone")}
              </p>
            )}
          </div>

          {/* Address */}
          <div>
            <label
              htmlFor="address"
              className="block text-sm font-bold text-slate-700"
            >
              Address
            </label>
            <input
              id="address"
              type="text"
              autoComplete="street-address"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className={inputClass("address")}
              placeholder="City or full address"
            />
            {fieldError("address") && (
              <p className="mt-1 text-xs font-medium text-red-600">
                {fieldError("address")}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="focus-ring w-full rounded-xl bg-navy px-5 py-3 text-sm font-bold text-white transition hover:bg-slate-800 disabled:opacity-50"
          >
            {submitting ? "Creating account…" : "Create account"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-bold text-navy underline underline-offset-2 hover:text-slate-700"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}