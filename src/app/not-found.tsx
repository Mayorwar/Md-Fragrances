import React from "react";
import Link from "next/link";
import { ArrowLeft, Search, Home } from "lucide-react";
import { BRAND_CONFIG } from "@/config/brand";

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-16 text-center">
      <div className="max-w-md space-y-6">
        <p className="text-sm font-bold uppercase tracking-widest text-brand">
          Error 404
        </p>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-900 tracking-tight">
          Page Not Found
        </h1>
        <p className="text-sm text-stone-500 leading-relaxed">
          The page you are looking for might have been moved, renamed, or is temporarily unavailable.
        </p>

        <div className="pt-2 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-stone-900 hover:bg-black text-white text-xs font-semibold rounded-md transition"
          >
            <Home className="w-4 h-4" /> Return Home
          </Link>
          <Link
            href="/shop"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-white border border-stone-300 text-stone-800 text-xs font-semibold rounded-md hover:bg-stone-50 transition"
          >
            <Search className="w-4 h-4" /> Explore Catalog
          </Link>
        </div>
      </div>
    </div>
  );
}
