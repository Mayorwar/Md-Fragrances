import React from "react";
import { CMSPage } from "@/components/storefront/CMSPage";
import { BRAND_CONFIG } from "@/config/brand";
import { getSiteSettings } from "@/lib/settings";

export const metadata = {
  title: "Privacy Policy",
};

export default async function PrivacyPage() {
  const cmsPage = await CMSPage({ slug: "privacy" });
  if (cmsPage) return cmsPage;
  const settings = await getSiteSettings();

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
      <div className="liquid-glass rounded-3xl p-7 sm:p-10 space-y-5 text-xs text-stone-700 leading-relaxed">
        <h1 className="text-3xl font-extrabold text-stone-900 tracking-tight mb-2">
          Privacy Policy
        </h1>
        <p>
          At {settings.brandName}, we take the privacy of our customers seriously. This policy describes how we collect, handle, and protect your personal information in compliance with the Nigeria Data Protection Regulation (NDPR).
        </p>

        <h2 className="text-base font-bold text-stone-900 pt-2">1. Information We Collect</h2>
        <p>
          When you place an order or contact us via WhatsApp, we collect details necessary to fulfill your delivery: your full name, email address (optional), phone number, and delivery street address.
        </p>

        <h2 className="text-base font-bold text-stone-900 pt-2">2. Payment Security</h2>
        <p>
          Orders are initiated via WhatsApp and finalized through direct bank transfer after order confirmation. We never request or store sensitive card numbers or bank passwords on our servers.
        </p>

        <h2 className="text-base font-bold text-stone-900 pt-2">3. Data Usage</h2>
        <p>
          Your data is used strictly to fulfill your orders, send order confirmations, and communicate dispatch tracking. We never sell or lease customer information to third parties.
        </p>

        <h2 className="text-base font-bold text-stone-900 pt-2">4. Contacting Us</h2>
        <p>
          If you have any questions about this privacy statement, please contact us at{" "}
          <a href={`mailto:${settings.supportEmail}`} className="text-brand underline">
            {settings.supportEmail}
          </a>
          .
        </p>
      </div>
    </div>
  );
}
