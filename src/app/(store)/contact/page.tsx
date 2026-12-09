import React from "react";
import { MessageSquare, Phone, Mail, MapPin } from "lucide-react";
import { getSiteSettings } from "@/lib/settings";
import { getCMS, DEFAULT_BRAND, DEFAULT_PAGES } from "@/lib/cms";
import { ContactForm } from "@/components/storefront/ContactForm";
import { generateGeneralWhatsAppUrl } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export default async function ContactPage() {
  const [settings, brand, pages] = await Promise.all([
    getSiteSettings(),
    getCMS("cms_brand", DEFAULT_BRAND),
    getCMS<Record<string, any>>("cms_pages", DEFAULT_PAGES),
  ]);

  const effectiveSettings = {
    ...settings,
    brandName: brand?.name || settings.brandName,
  };
  const cmsDoc = pages?.contact;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
      {/* Header Card (Single H1 — no duplicate headings) */}
      <div className="liquid-glass rounded-3xl p-7 sm:p-10 text-center max-w-3xl mx-auto space-y-3">
        <span className="text-[11px] uppercase font-bold tracking-[0.2em] text-brand">
          Fragrance Concierge
        </span>
        {cmsDoc?.published && cmsDoc?.content ? (
          <article
            className="cms-prose max-w-none mx-auto"
            dangerouslySetInnerHTML={{ __html: cmsDoc.content }}
          />
        ) : (
          <>
            <h1 className="text-3xl font-extrabold text-stone-900 tracking-tight">
              We Are Here to Assist You
            </h1>
            <p className="text-sm text-stone-600">
              Have an inquiry about scent recommendations, tracking, or bespoke gifting? Reach out anytime.
            </p>
          </>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Contact Info Box */}
        <div className="liquid-glass p-6 sm:p-7 rounded-3xl space-y-5 h-fit">
          <h2 className="text-sm font-bold text-stone-900 uppercase tracking-[0.12em] pb-2.5 border-b border-stone-200/70">
            Customer Concierge
          </h2>

          <div className="space-y-4 text-xs text-stone-600">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-[#6B4226]/10 text-brand flex-shrink-0">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <strong className="text-stone-900 block">Fulfillment Hub</strong>
                <span>{effectiveSettings.address}</span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-[#6B4226]/10 text-brand flex-shrink-0">
                <Phone className="w-4 h-4" />
              </div>
              <div>
                <strong className="text-stone-900 block">Phone Support</strong>
                <a href={`tel:${effectiveSettings.supportPhone}`} className="hover:text-brand transition">
                  {effectiveSettings.supportPhone}
                </a>
                <span className="text-stone-500 block mt-0.5">{effectiveSettings.businessHours}</span>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="p-2 rounded-xl bg-[#6B4226]/10 text-brand flex-shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <div>
                <strong className="text-stone-900 block">Email</strong>
                <a href={`mailto:${effectiveSettings.supportEmail}`} className="text-brand hover:underline font-medium">
                  {effectiveSettings.supportEmail}
                </a>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-stone-200/70">
            <a
              href={generateGeneralWhatsAppUrl(effectiveSettings)}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3.5 px-4 liquid-glass-button text-white text-xs font-semibold rounded-full flex items-center justify-center gap-2 transition"
            >
              <MessageSquare className="w-4 h-4" /> Message Us on WhatsApp
            </a>
          </div>
        </div>

        {/* Contact Form */}
        <div className="liquid-glass p-6 sm:p-7 rounded-3xl">
          <ContactForm
            whatsappNumber={effectiveSettings.whatsappNumber}
            brandName={effectiveSettings.brandName}
            supportEmail={effectiveSettings.supportEmail}
          />
        </div>
      </div>
    </div>
  );
}
