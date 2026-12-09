import React from "react";
import { CMSPage } from "@/components/storefront/CMSPage";
import Link from "next/link";
import { BRAND_CONFIG } from "@/config/brand";
import { ArrowRight, Sparkles, Shield, HeartHandshake } from "lucide-react";

export const metadata = {
  title: "About Us",
  description: `Discover the philosophy, craftsmanship, and olfactory artistry behind ${BRAND_CONFIG.name}.`,
};

export default async function AboutPage() {
  const cmsPage = await CMSPage({ slug: "about" });
  if (cmsPage) return cmsPage;
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
      {/* Intro Header */}
      <div className="liquid-glass rounded-3xl p-8 sm:p-12 text-center max-w-3xl mx-auto space-y-4">
        <span className="text-[11px] uppercase font-bold tracking-[0.2em] text-brand">
          The Philosophy
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-900 tracking-tight">
          Fine Perfumery. Uncompromising Craft.
        </h1>
        <p className="text-stone-600 text-sm sm:text-base leading-relaxed">
          {BRAND_CONFIG.name} was founded with a singular commitment: crafting long-lasting extraits and eau de parfums balanced to radiate elegance through warm West African days and evenings.
        </p>
      </div>

      {/* Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 liquid-glass-card rounded-2xl space-y-3">
          <div className="w-11 h-11 rounded-xl bg-[#6B4226]/10 text-brand flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold text-stone-900">Formulated for Longevity</h2>
          <p className="text-xs text-stone-600 leading-relaxed">
            Our extraits and eau de parfums feature high aromatic oil concentrations balanced to project cleanly and last over 12 hours in warm climates.
          </p>
        </div>

        <div className="p-6 liquid-glass-card rounded-2xl space-y-3">
          <div className="w-11 h-11 rounded-xl bg-[#6B4226]/10 text-brand flex items-center justify-center">
            <Shield className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold text-stone-900">Rare Aromatic Oils</h2>
          <p className="text-xs text-stone-600 leading-relaxed">
            Every blend pairs rich oud, amber, vanilla, and florals with meticulous maceration — creating signature scents with depth and unmistakable presence.
          </p>
        </div>

        <div className="p-6 liquid-glass-card rounded-2xl space-y-3">
          <div className="w-11 h-11 rounded-xl bg-[#6B4226]/10 text-brand flex items-center justify-center">
            <HeartHandshake className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold text-stone-900">Nationwide Reliability</h2>
          <p className="text-xs text-stone-600 leading-relaxed">
            From seamless WhatsApp direct ordering and bank transfer confirmation to insured glass packaging across all 36 states, every order is handled with care.
          </p>
        </div>
      </div>

      {/* Call to action */}
      <div className="text-center pt-2">
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 px-7 py-3.5 liquid-glass-button text-white text-sm font-semibold rounded-full transition"
        >
          Explore Our Fragrances <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
