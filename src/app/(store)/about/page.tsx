import React from "react";
import { CMSPage } from "@/components/storefront/CMSPage";
import Link from "next/link";
import { BRAND_CONFIG } from "@/config/brand";
import { ArrowRight, Sparkles, Shield, HeartHandshake } from "lucide-react";

export const metadata = {
  title: `About Us | ${BRAND_CONFIG.name}`,
  description: `Discover the philosophy, craftsmanship, and ambition behind ${BRAND_CONFIG.name}.`,
};

export default async function AboutPage() {
  const cmsPage = await CMSPage({slug:"about"});
  if (cmsPage) return cmsPage;
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-16">
      {/* Intro Header */}
      <div className="text-center max-w-2xl mx-auto space-y-4">
        <span className="text-xs uppercase font-bold tracking-widest text-brand">
          The Philosophy
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-900 tracking-tight">
          Curated Essentials. Uncompromising Standards.
        </h1>
        <p className="text-stone-600 text-sm sm:text-base leading-relaxed">
          {BRAND_CONFIG.name} was established in Lagos with a singular commitment: delivering meticulously formulated luxury essentials and lifestyle goods designed to stand the test of time and climate.
        </p>
      </div>

      {/* Visual Break */}
      <div className="relative aspect-[21/9] rounded-xl overflow-hidden bg-stone-100 border border-stone-200">
        <div className="absolute inset-0 flex items-center justify-center text-stone-400" aria-label="No image"><span className="text-3xl">▧</span></div>
      </div>

      {/* Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-4">
        <div className="p-6 bg-white rounded-lg border border-stone-200 shadow-clean space-y-3">
          <Sparkles className="w-6 h-6 text-brand" />
          <h3 className="text-base font-bold text-stone-900">Formulated for Longevity</h3>
          <p className="text-xs text-stone-600 leading-relaxed">
            Our extraits and eau de parfums feature high oil concentrations specifically balanced to project cleanly and last over 12 hours under Nigerian heat and humidity.
          </p>
        </div>

        <div className="p-6 bg-white rounded-lg border border-stone-200 shadow-clean space-y-3">
          <Shield className="w-6 h-6 text-brand" />
          <h3 className="text-base font-bold text-stone-900">Universal Craftsmanship</h3>
          <p className="text-xs text-stone-600 leading-relaxed">
            While we launch with our signature fragrance line, our roadmap includes precision watches and tailored executive wearâ€”each adhering to identical benchmarks of quality.
          </p>
        </div>

        <div className="p-6 bg-white rounded-lg border border-stone-200 shadow-clean space-y-3">
          <HeartHandshake className="w-6 h-6 text-brand" />
          <h3 className="text-base font-bold text-stone-900">Nationwide Reliability</h3>
          <p className="text-xs text-stone-600 leading-relaxed">
            From seamless WhatsApp direct ordering and bank transfer confirmation to tracked dispatch across all 36 states, we believe customer care is as essential as product design.
          </p>
        </div>
      </div>

      {/* Call to action */}
      <div className="text-center pt-8">
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 px-6 py-3 bg-brand hover:bg-brand-hover text-white text-sm font-semibold rounded-md transition shadow-sm"
        >
          Explore Our Collection <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  );
}
