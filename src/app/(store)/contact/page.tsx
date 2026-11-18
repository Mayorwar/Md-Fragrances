import React from "react";
import { CMSPage } from "@/components/storefront/CMSPage";
import { MessageSquare, Phone, Mail, MapPin } from "lucide-react";
import { getSiteSettings } from "@/lib/settings";
import { ContactForm } from "@/components/storefront/ContactForm";
import { generateGeneralWhatsAppUrl } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export default async function ContactPage() {
  const cmsPage = await CMSPage({slug:"contact"});
  const settings = await getSiteSettings();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12">
      {cmsPage}
      <div className="text-center max-w-xl mx-auto space-y-3">
        <span className="text-xs uppercase font-bold tracking-widest text-brand">
          Get in Touch
        </span>
        <h1 className="text-3xl font-extrabold text-stone-900 tracking-tight">
          We Are Here to Assist You
        </h1>
        <p className="text-sm text-stone-500">
          Have an inquiry about scent recommendations, tracking, or corporate bulk gifting? Reach out anytime.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        {/* Contact Info Box */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-lg border border-stone-200 shadow-clean space-y-4">
            <h2 className="text-sm font-bold text-stone-900 uppercase tracking-wider pb-2 border-b border-stone-100">
              Customer Concierge
            </h2>

            <div className="space-y-4 text-xs text-stone-600">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-brand mt-0.5 flex-shrink-0" />
                <div>
                  <strong className="text-stone-900 block">Fulfillment Hub</strong>
                  <span>{settings.address}</span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-brand mt-0.5 flex-shrink-0" />
                <div>
                  <strong className="text-stone-900 block">Phone Support</strong>
                  <span>{settings.supportPhone}</span>
                  <span className="text-stone-400 block">{settings.businessHours}</span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-brand mt-0.5 flex-shrink-0" />
                <div>
                  <strong className="text-stone-900 block">Email</strong>
                  <a href={`mailto:${settings.supportEmail}`} className="text-brand hover:underline">
                    {settings.supportEmail}
                  </a>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-stone-100">
              <a
                href={generateGeneralWhatsAppUrl(settings)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 px-4 bg-[#6B4226] hover:bg-[#4A2C17] text-white text-xs font-semibold rounded-md flex items-center justify-center gap-2 transition shadow-sm"
              >
                <MessageSquare className="w-4 h-4" /> Message Us on WhatsApp
              </a>
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <div className="bg-white p-6 rounded-lg border border-stone-200 shadow-clean">
          <ContactForm />
        </div>
      </div>
    </div>
  );
}
