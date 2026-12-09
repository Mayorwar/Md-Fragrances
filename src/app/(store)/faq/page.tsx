import React from "react";
import { CMSPage } from "@/components/storefront/CMSPage";
import { BRAND_CONFIG } from "@/config/brand";

export const metadata = {
  title: "FAQ",
  description: "Frequently asked questions regarding fragrance authenticity, ordering, payment, and delivery.",
};

export default async function FAQPage() {
  const cmsPage = await CMSPage({ slug: "faq" });
  if (cmsPage) return cmsPage;

  const faqs = [
    {
      q: "Are your fragrances 100% authentic and long-lasting?",
      a: "Yes, without exception. All fragrances are compounded with premium aromatic oils at high concentrations (Extrait de Parfum and Eau de Parfum) crafted for longevity in warm climates.",
    },
    {
      q: "How do I pay for my order?",
      a: "Place your order seamlessly via WhatsApp. Once our team confirms your fragrances and delivery destination, you pay by direct bank transfer to our verified bank account.",
    },
    {
      q: "How long does delivery take?",
      a: "Orders in Lagos arrive within 24 to 48 hours. Orders to Abuja, Port Harcourt, Ibadan, and other southern and central hubs typically arrive in 2 to 3 business days. Northern destinations take 3 to 5 business days.",
    },
    {
      q: "How does the 'Place order on WhatsApp' button work?",
      a: "When you place an order on WhatsApp, an official order record is created in our system and WhatsApp opens with your pre-filled items, delivery address, and order number so our concierge can confirm immediately.",
    },
    {
      q: "What is your return policy?",
      a: "We accept returns on unopened, factory-sealed perfume bottles within 7 calendar days of receipt. Due to hygiene standards, unsealed or sprayed bottles cannot be returned.",
    },
  ];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
      <div className="liquid-glass rounded-3xl p-7 sm:p-9">
        <h1 className="text-3xl font-extrabold text-stone-900 tracking-tight">
          Frequently Asked Questions
        </h1>
        <p className="text-sm text-stone-600 mt-1.5">
          Everything you need to know about our perfumes, ordering, and nationwide delivery.
        </p>
      </div>

      <div className="space-y-4">
        {faqs.map((faq, idx) => (
          <div key={idx} className="p-6 liquid-glass-card rounded-2xl space-y-2">
            <h2 className="text-sm font-bold text-stone-900">{faq.q}</h2>
            <p className="text-xs text-stone-600 leading-relaxed">{faq.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
