"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { AuthGuard } from "@/lib/auth-guard";
import { useAuth } from "@/lib/auth-context";
import { apiFetch } from "@/lib/api-client";

type ProfileData = {
  name: string | null;
  phone: string | null;
  address: string | null;
};

function ProfilePageContent() {
  const { user, logout } = useAuth();

  const initials = user?.profile?.name
    ? user.profile.name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2)
    : user?.email?.slice(0, 2).toUpperCase() || "OP";

  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Form fields
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  // Load profile on mount
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const data = await apiFetch<{ email: string; role: string; profile: ProfileData }>("/api/auth/me");
        if (cancelled) return;
        const p = data.profile;
        setProfile(p);
        setName(p.name ?? "");
        setPhone(p.phone ?? "");
        setAddress(p.address ?? "");
      } catch {
        if (!cancelled) setError("Unable to load profile data.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, []);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      const updated = await apiFetch<ProfileData>("/api/profiles/me", {
        method: "PUT",
        body: JSON.stringify({
          name: name || null,
          phone: phone || null,
          address: address || null,
        }),
      });
      setProfile(updated);
      setSuccess("Profile updated successfully.");
    } catch {
      setError("Unable to update profile. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-sm text-slate-400">Loading profile…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen lg:flex">
      {/* ── Sidebar ─────────────────────────────────────────────── */}
      <aside className="bg-navy p-5 text-white lg:flex lg:min-h-screen lg:w-72 lg:flex-col lg:p-7">
        <Link href="/" className="flex items-center gap-3" aria-label="TrackFlow home">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-mint font-bold text-black">▦</span>
          <span>
            <span className="block font-extrabold tracking-[0.12em]">TRACKFLOW</span>
            <span className="text-xs text-white/50">Operations workspace</span>
          </span>
        </Link>
        <nav className="mt-10 flex gap-2 overflow-x-auto lg:block" aria-label="Operations navigation">
          <Link href="/" className="mb-2 block whitespace-nowrap rounded-xl px-4 py-3 text-sm font-semibold text-white/60 transition hover:bg-white/5 hover:text-white">Overview</Link>
          <Link href="/suppliers" className="mb-2 block whitespace-nowrap rounded-xl px-4 py-3 text-sm font-semibold text-white/60 transition hover:bg-white/5 hover:text-white">Supplier directory</Link>
          <Link href="/incidents" className="mb-2 block whitespace-nowrap rounded-xl px-4 py-3 text-sm font-semibold text-white/60 transition hover:bg-white/5 hover:text-white">Incident analysis</Link>
          <Link href="/account/profile" aria-current="page" className="mb-2 block whitespace-nowrap rounded-xl bg-white/10 px-4 py-3 text-sm font-semibold text-mint">My profile</Link>
        </nav>
        <div className="mt-auto hidden rounded-2xl border border-white/10 bg-white/5 p-4 lg:block">
          <p className="text-xs uppercase tracking-widest text-white/40">Account</p>
          <p className="mt-3 text-sm font-bold">Profile settings</p>
          <p className="mt-2 text-xs leading-5 text-white/50">Manage your personal information and contact details.</p>
        </div>
        <div className="mt-4 hidden items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 lg:flex">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-mint font-bold text-black" aria-label={`Signed in as ${user?.email}`}>{initials}</div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-white">{user?.email}</p>
            <button type="button" onClick={logout} className="text-xs text-white/50 underline underline-offset-2 hover:text-red-300">Sign out</button>
          </div>
        </div>
      </aside>

      {/* ── Main content ────────────────────────────────────────── */}
      <main className="min-w-0 flex-1 p-5 sm:p-8 lg:p-12">
        <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-bold text-slate-400">ACCOUNT / PROFILE</p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">My profile</h1>
            <p className="mt-3 max-w-2xl text-slate-500">View your account email and update your personal information.</p>
          </div>
        </header>

        {/* ── Email (read-only) ─────────────────────────────────── */}
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <p className="text-xs font-extrabold uppercase tracking-widest text-slate-400">Email address</p>
          <p className="mt-3 text-lg font-bold text-navy">{user?.email}</p>
          <p className="mt-1 text-xs text-slate-400">Your email is used for login and notifications. It cannot be changed here.</p>
        </section>

        {/* ── Profile form ──────────────────────────────────────── */}
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5">
            <p className="text-xs font-extrabold uppercase tracking-widest text-emerald-700">Personal information</p>
            <h2 className="mt-1 text-xl font-extrabold">Edit your profile</h2>
            <p className="mt-2 text-sm text-slate-500">Update your name, phone number, and address.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <label className="block text-sm font-bold text-slate-700">
              Name
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={120}
                placeholder="Your full name"
                className="focus-ring mt-2 block w-full rounded-xl border border-slate-200 px-3 py-2.5 font-medium"
              />
            </label>

            <label className="block text-sm font-bold text-slate-700">
              Phone
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                maxLength={30}
                placeholder="+1 555 123 4567"
                className="focus-ring mt-2 block w-full rounded-xl border border-slate-200 px-3 py-2.5 font-medium"
              />
            </label>

            <label className="block text-sm font-bold text-slate-700">
              Address
              <textarea
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                maxLength={250}
                rows={3}
                placeholder="Street, city, postal code"
                className="focus-ring mt-2 block w-full rounded-xl border border-slate-200 px-3 py-2.5 font-medium resize-y"
              />
            </label>

            {error && (
              <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-semibold text-rose-800">
                {error}
              </div>
            )}
            {success && (
              <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">
                {success}
              </div>
            )}

            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                className="focus-ring rounded-xl bg-navy px-5 py-3 text-sm font-bold text-white transition hover:bg-slate-800 disabled:cursor-wait disabled:opacity-60"
              >
                {saving ? "Saving…" : "Save changes"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setName(profile?.name ?? "");
                  setPhone(profile?.phone ?? "");
                  setAddress(profile?.address ?? "");
                  setError("");
                  setSuccess("");
                }}
                disabled={saving}
                className="focus-ring rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}

export default function ProfilePage() {
  return <AuthGuard><ProfilePageContent /></AuthGuard>;
}