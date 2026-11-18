"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Mail, AlertCircle, Loader2 } from "lucide-react";
import { BRAND_CONFIG } from "@/config/brand";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Authentication failed.");
      }

      router.push("/admin");
      router.refresh();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Invalid credentials.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-stone-900">
      <div className="w-full max-w-md bg-stone-950 border border-stone-800 rounded-xl p-8 shadow-2xl text-stone-200 space-y-6">
        <div className="text-center space-y-2">
          <h1 className="font-heading font-extrabold text-2xl text-white tracking-tight">
            {BRAND_CONFIG.name}
          </h1>
          <p className="text-xs text-stone-400 uppercase tracking-widest font-semibold">
            Administrative Access
          </p>
        </div>

        {errorMessage && (
          <div className="p-3 bg-red-950/50 border border-red-800/80 rounded-md flex items-start gap-2.5 text-xs text-red-200">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-red-400" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-300 mb-1">
              Admin Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 w-4 h-4 text-stone-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="mayorsdeck83@gmail.com"
                className="w-full pl-9 pr-3 py-2 text-xs bg-stone-900 border border-stone-800 rounded-md text-white placeholder-stone-600 focus:border-brand focus:ring-1 focus:ring-brand outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-300 mb-1">
              Master Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 w-4 h-4 text-stone-500" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full pl-9 pr-3 py-2 text-xs bg-stone-900 border border-stone-800 rounded-md text-white placeholder-stone-600 focus:border-brand focus:ring-1 focus:ring-brand outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-brand hover:bg-brand-hover text-white text-xs font-semibold rounded-md transition shadow-sm disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Authenticate as Admin"}
          </button>
        </form>

        <div className="pt-2 text-center text-[11px] text-stone-500">
          Admin credentials are read strictly from your environment variables (`ADMIN_EMAIL` & `ADMIN_PASSWORD`).
        </div>
      </div>
    </div>
  );
}
