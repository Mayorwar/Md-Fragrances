import React from "react";
import { CMSPage } from "@/components/storefront/CMSPage";
import { BRAND_CONFIG } from "@/config/brand";

export const metadata = {
  title: `Privacy Policy | ${BRAND_CONFIG.name}`,
};

export default async function PrivacyPage() {
  const cmsPage = await CMSPage({slug:"privacy"});
  if (cmsPage) return cmsPage;
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-6 text-xs text-stone-700 leading-relaxed">
      <h1 className="text-3xl font-extrabold text-stone-900 tracking-tight mb-4">
        Privacy Policy
      </h1>
      <p>
        At {BRAND_CONFIG.name} (operating as {BRAND_CONFIG.legalName}), we take the privacy of our customers seriously. This policy describes how we collect, handle, and protect your personal information in compliance with the Nigeria Data Protection Regulation (NDPR).
      </p>

      <h2 className="text-base font-bold text-stone-900 pt-4">1. Information We Collect</h2>
      <p>
        When you make a purchase on our website or contact us via WhatsApp, we collect details necessary to fulfill your delivery: your full name, email address, phone number, and delivery street address.
      </p>

      <h2 className="text-base font-bold text-stone-900 pt-4">2. Payment Security</h2>
      <p>
        Orders are initiated via WhatsApp and finalized through direct bank transfer after order confirmation. We never request or store sensitive card numbers or bank passwords on our servers.
      </p>

      <h2 className="text-base font-bold text-stone-900 pt-4">3. Data Usage</h2>
      <p>
        Your data is used strictly to fulfill your orders, send order confirmations via email/SMS, and communicate dispatch tracking. We never sell or lease customer information to third parties.
      </p>

      <h2 className="text-base font-bold text-stone-900 pt-4">4. Contacting Us</h2>
      <p>
        If you have any questions about this privacy statement, please contact us at {BRAND_CONFIG.contact.email}.
      </p>
    </div>
  );
}
