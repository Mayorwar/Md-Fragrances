import React from "react";
import Link from "next/link";
import { BRAND_CONFIG } from "@/config/brand";
import { MessageSquare, Building, Truck, Clock } from "lucide-react";
import type { SiteSettingsData } from "@/lib/settings";
import type { SeedCategory } from "@/lib/seed-data";
import { generateGeneralWhatsAppUrl } from "@/lib/whatsapp";

interface FooterProps {
  settings?: SiteSettingsData;
  navigation?: { id: string; label: string; href: string; order: number; visible: boolean }[];
  activeCategories?: SeedCategory[];
  activeCategorySlugs?: Set<string>;
}

export function Footer({
  settings,
  navigation = [],
  activeCategories = [],
  activeCategorySlugs = new Set<string>(),
}: FooterProps) {
  const brandName = settings?.brandName || BRAND_CONFIG.name;
  const whatsappNumber = settings?.whatsappNumber || BRAND_CONFIG.contact.whatsappNumber;
  const phoneDisplay = settings?.supportPhone || BRAND_CONFIG.contact.phoneDisplay;
  const email = settings?.supportEmail || BRAND_CONFIG.contact.email;
  const address = settings?.address || BRAND_CONFIG.contact.address;
  const businessHours = settings?.businessHours || BRAND_CONFIG.contact.businessHours;

  const supportLinks = navigation.length
    ? navigation
    : [
        { id: "f-delivery", label: "Delivery & Shipping Fees", href: "/delivery-returns", order: 0, visible: true },
        { id: "f-faq", label: "Frequently Asked Questions", href: "/faq", order: 1, visible: true },
        { id: "f-contact", label: "Contact Customer Care", href: "/contact", order: 2, visible: true },
        { id: "f-privacy", label: "Privacy Policy", href: "/privacy", order: 3, visible: true },
        { id: "f-terms", label: "Terms of Service", href: "/terms", order: 4, visible: true },
      ];

  return (
    <footer className="relative bg-[#2B1A10] text-stone-300 pt-16 pb-12 border-t border-white/10 overflow-hidden">
      {/* Subtle warm coconut ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/4 w-96 h-96 rounded-full bg-[#6B4226]/30 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-1/6 w-80 h-80 rounded-full bg-[#A67B5B]/15 blur-3xl"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-10 pb-12 border-b border-white/10">
          {/* Brand Info Glass Card */}
          <div className="lg:col-span-2 liquid-glass-dark rounded-3xl p-6 sm:p-7 space-y-4">
            <Link href="/" className="inline-block">
              <span className="font-heading font-extrabold text-2xl tracking-tight text-white">
                {brandName}
              </span>
              <span className="block text-[10px] uppercase tracking-[0.22em] text-brand-200/80 font-semibold mt-0.5">
                Fine Perfumery
              </span>
            </Link>
            <p className="text-sm text-stone-300/90 max-w-sm leading-relaxed">
              {settings?.tagline || BRAND_CONFIG.description}
            </p>
            <div className="pt-1">
              <a
                href={generateGeneralWhatsAppUrl({
                  brandName,
                  whatsappNumber,
                  generalWhatsAppMessage: settings?.generalWhatsAppMessage,
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 liquid-glass-button text-white text-xs font-semibold rounded-full transition"
              >
                <MessageSquare className="w-4 h-4" />
                Order on WhatsApp
              </a>
            </div>
          </div>

          {/* Fragrance Collections */}
          <div className="space-y-3 pt-2">
            <h3 className="text-xs font-bold text-stone-100 uppercase tracking-[0.16em]">
              Collections
            </h3>
            <ul className="space-y-2.5 text-sm text-stone-300/85">
              <li>
                <Link href="/shop" className="hover:text-white transition">
                  All Fragrances
                </Link>
              </li>
              {activeCategories.length > 0 ? (
                activeCategories.slice(0, 6).map((cat) => (
                  <li key={cat.id}>
                    <Link
                      href={`/shop/${encodeURIComponent(cat.slug)}`}
                      className="hover:text-white transition"
                    >
                      {cat.name}
                    </Link>
                  </li>
                ))
              ) : (
                activeCategorySlugs.has("perfumes") && (
                  <li>
                    <Link href="/shop/perfumes" className="hover:text-white transition">
                      Perfumes & Extraits
                    </Link>
                  </li>
                )
              )}
              <li>
                <Link href="/shop?sort=newest" className="hover:text-white transition">
                  New Arrivals
                </Link>
              </li>
              <li>
                <Link href="/shop?sort=featured" className="hover:text-white transition">
                  Best Sellers
                </Link>
              </li>
            </ul>
          </div>

          {/* Customer Care */}
          <div className="space-y-3 pt-2">
            <h3 className="text-xs font-bold text-stone-100 uppercase tracking-[0.16em]">
              Customer Care
            </h3>
            <ul className="space-y-2.5 text-sm text-stone-300/85">
              {supportLinks.map((item) => (
                <li key={item.id}>
                  <Link href={item.href} className="hover:text-white transition">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Details */}
          <div className="space-y-3 pt-2">
            <h3 className="text-xs font-bold text-stone-100 uppercase tracking-[0.16em]">
              Direct Concierge
            </h3>
            <p className="text-sm text-stone-300/85 leading-relaxed">
              {address}
              <br />
              <a href={`tel:${phoneDisplay}`} className="hover:text-white transition">
                {phoneDisplay}
              </a>
              <br />
              <a href={`mailto:${email}`} className="hover:text-white underline underline-offset-2">
                {email}
              </a>
            </p>
            <p className="text-xs text-stone-400 pt-1">{businessHours}</p>
          </div>
        </div>

        {/* Bottom Strip */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-stone-400">
          <p>
            &copy; {new Date().getFullYear()} {brandName}. All rights reserved.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
            <span className="flex items-center gap-1.5 text-stone-300">
              <Building className="w-4 h-4 text-brand-500" /> Bank Transfer on Confirmation
            </span>
            <span className="flex items-center gap-1.5 text-stone-300">
              <Truck className="w-4 h-4 text-brand-500" /> Nationwide Delivery
            </span>
            <span className="flex items-center gap-1.5 text-stone-300">
              <Clock className="w-4 h-4 text-brand-200" /> Fast WhatsApp Response
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
