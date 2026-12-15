"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Shield } from "lucide-react";
import { NordLogo } from "@/components/Logo";

export default function SuperAdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("superadmin");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid credentials");
        return;
      }
      if (data.role !== "superadmin") {
        setError("Super Admin privileges required for this portal.");
        return;
      }
      router.push("/super-admin");
      router.refresh();
    } catch {
      setError("Network error during login");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070606] text-[#F7F3EB] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-[#110F0E] border border-[#D4A857]/25 p-8 shadow-[0_30px_90px_rgba(0,0,0,0.8)]">
        <div className="flex items-center justify-between mb-8">
          <NordLogo />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] text-[#B8AD9E] hover:text-[#D4A857]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Site
          </Link>
        </div>

        <div className="flex items-center gap-2 text-[#D4A857] text-[11px] uppercase tracking-[0.26em] mb-2">
          <Shield className="w-3.5 h-3.5" />
          <span>Platform Administration</span>
        </div>
        <h1 className="font-serif text-3xl text-[#F7F3EB]">Super Admin Sign In</h1>
        <p className="mt-1.5 text-xs text-[#B8AD9E]">
          Manage restaurants, subscriptions, platform billing, security, and backups.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200">
              {error}
            </div>
          )}

          <div>
            <label className="block text-[11px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1.5">
              Username
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-[#070606] border border-[#D4A857]/25 text-sm text-[#F7F3EB] focus:outline-none focus:border-[#D4A857]"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-[0.18em] text-[#B8AD9E] mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full px-4 py-3 rounded-xl bg-[#070606] border border-[#D4A857]/25 text-sm text-[#F7F3EB] focus:outline-none focus:border-[#D4A857]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-full bg-[#D4A857] text-[#070606] text-xs font-semibold uppercase tracking-[0.22em] hover:bg-[#F3E6CE] transition-colors disabled:opacity-50 cursor-pointer"
          >
            {loading ? "Signing In..." : "Access Platform Console"}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-[#D4A857]/15 flex items-center justify-between text-[11px] text-[#B8AD9E]/75">
          <span>
            Default: <code className="text-[#F3E6CE]">superadmin</code> /{" "}
            <code className="text-[#F3E6CE]">superadmin2026</code>
          </span>
          <Link href="/admin/login" className="text-[#D4A857] hover:underline">
            Restaurant Admin →
          </Link>
        </div>
      </div>
    </div>
  );
}
