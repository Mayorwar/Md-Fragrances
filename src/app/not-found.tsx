import React from "react";
import Link from "next/link";
import { Search, Home, Sparkles } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[72vh] flex items-center justify-center px-4 py-16 text-center">
      <div className="max-w-md w-full liquid-glass rounded-3xl p-8 sm:p-10 space-y-6">
        <div className="w-14 h-14 mx-auto rounded-2xl liquid-glass-subtle flex items-center justify-center text-brand">
          <Sparkles className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand">
            Error 404
          </p>
          <h1 className="text-3xl font-extrabold text-stone-900 tracking-tight">
            Page Not Found
          </h1>
          <p className="text-sm text-stone-600 leading-relaxed">
            The fragrance or page you are looking for may have been renamed, moved, or is currently unavailable.
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 liquid-glass-button text-white text-xs font-semibold rounded-full transition"
          >
            <Home className="w-4 h-4" /> Return Home
          </Link>
          <Link
            href="/shop"
            className="inline-flex items-center justify-center gap-2 px-5 py-3 liquid-glass-pill text-stone-800 hover:text-brand text-xs font-semibold rounded-full transition"
          >
            <Search className="w-4 h-4" /> Browse Fragrances
          </Link>
        </div>
      </div>
    </div>
  );
}
