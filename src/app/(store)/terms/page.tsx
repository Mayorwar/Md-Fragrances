import React from "react";
import { CMSPage } from "@/components/storefront/CMSPage";
import { BRAND_CONFIG } from "@/config/brand";
import { getSiteSettings } from "@/lib/settings";

export const metadata = {
  title: "Terms of Service",
};

export default async function TermsPage() {
  const cmsPage = await CMSPage({ slug: "terms" });
  if (cmsPage) return cmsPage;
  const settings = await getSiteSettings();

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="liquid-glass rounded-3xl p-7 sm:p-10 space-y-5 text-xs text-stone-700 leading-relaxed">
        <h1 className="text-3xl font-extrabold text-stone-900 tracking-tight mb-2">
          Terms of Service
        </h1>
        <p>
          Welcome to {settings.brandName}. By accessing our website, browsing our fragrance catalog, or placing an order, you agree to comply with the terms and conditions outlined below.
        </p>

        <h2 className="text-base font-bold text-stone-900 pt-2">1. Pricing and Availability</h2>
        <p>
          All product prices are quoted in Nigerian Naira (₦) and include applicable Nigerian taxes. We reserve the right to modify prices or adjust product availability at our discretion without prior notice.
        </p>

        <h2 className="text-base font-bold text-stone-900 pt-2">2. Order Acceptance</h2>
        <p>
          Receipt of an electronic order confirmation or WhatsApp initiation does not constitute final order acceptance. We reserve the right to cancel or refuse any order in the event of stock discrepancy or suspected fraudulent activity.
        </p>

        <h2 className="text-base font-bold text-stone-900 pt-2">3. Governing Law</h2>
        <p>
          These terms are governed by and construed in accordance with the laws of the Federal Republic of Nigeria.
        </p>
      </div>
    </div>
  );
}
