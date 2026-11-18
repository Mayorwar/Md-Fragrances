import React from "react";
import { CMSPage } from "@/components/storefront/CMSPage";
import { BRAND_CONFIG } from "@/config/brand";

export const metadata = {
  title: `FAQ | ${BRAND_CONFIG.name}`,
  description: "Frequently asked questions regarding ordering, payment, authenticity, and shipping.",
};

export default async function FAQPage() {
  const cmsPage = await CMSPage({slug:"faq"});
  if (cmsPage) return cmsPage;
  const faqs = [
    {
      q: "Are MD Store fragrances 100% authentic and original?",
      a: "Yes, without exception. All fragrances are compounded with premium French and European aromatic oils, formulated at high concentrations (Extrait de Parfum and EDP) specifically crafted for longevity in West African weather.",
    },
    {
      q: "How do I pay for my order?",
      a: "You place your order seamlessly via WhatsApp. Once our team confirms your items and delivery destination, you pay securely by direct bank transfer to our verified bank account.",
    },
    {
      q: "How long does delivery take?",
      a: "Orders in Lagos arrive within 24 to 48 hours. Orders to Abuja, Port Harcourt, Ibadan, and other southern and central hubs typically arrive in 2 to 3 business days. Northern destinations take 3 to 5 business days.",
    },
    {
      q: "How does the 'Order via WhatsApp' button work?",
      a: "When you select WhatsApp checkout, an official order record is generated in our system with status 'Pending (WhatsApp)'. It opens WhatsApp with your pre-filled cart items, delivery address, and order ID so our customer care representative can verify your order immediately.",
    },
    {
      q: "What is your return policy?",
      a: "We accept returns on un-opened, factory-sealed products within 7 calendar days of receipt. Due to health and hygiene standards, unsealed or tested fragrance bottles cannot be returned.",
    },
    {
      q: "When will watches and apparel be available?",
      a: "We are currently preparing the launch of our precision timepiece line and executive corporate wear. Follow our social channels or join our newsletter to be notified when the new departments open.",
    },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-stone-900 tracking-tight">
          Frequently Asked Questions
        </h1>
        <p className="text-sm text-stone-500 mt-1">
          Everything you need to know about purchasing, shipping, and payment.
        </p>
      </div>

      <div className="space-y-4">
        {faqs.map((faq, idx) => (
          <div key={idx} className="p-5 bg-white rounded-lg border border-stone-200 shadow-clean space-y-2">
            <h3 className="text-sm font-bold text-stone-900">{faq.q}</h3>
            <p className="text-xs text-stone-600 leading-relaxed">{faq.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
