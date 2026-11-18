import React from "react";
import Link from "next/link";
import { BRAND_CONFIG } from "@/config/brand";
import { MessageSquare, Building, Truck, Clock } from "lucide-react";
import type { SiteSettingsData } from "@/lib/settings";
import { generateGeneralWhatsAppUrl } from "@/lib/whatsapp";

interface FooterProps {
  settings?: SiteSettingsData;
  navigation?: {id:string;label:string;href:string;order:number;visible:boolean}[];
}

export function Footer({ settings, navigation = [] }: FooterProps) {
  const brandName = settings?.brandName || BRAND_CONFIG.name;
  const whatsappNumber = settings?.whatsappNumber || BRAND_CONFIG.contact.whatsappNumber;
  const phoneDisplay = settings?.supportPhone || BRAND_CONFIG.contact.phoneDisplay;
  const email = settings?.supportEmail || BRAND_CONFIG.contact.email;
  const address = settings?.address || BRAND_CONFIG.contact.address;
  const businessHours = settings?.businessHours || BRAND_CONFIG.contact.businessHours;

  return (
    <footer className="bg-[#2B1A10] text-stone-300 pt-16 pb-12 border-t border-stone-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-stone-800">
          {/* Brand Info */}
          <div className="lg:col-span-2 space-y-4">
            <Link href="/" className="inline-block">
              <span className="font-heading font-bold text-2xl tracking-tight text-white">
                {brandName}
              </span>
            </Link>
            <p className="text-sm text-stone-400 max-w-sm leading-relaxed">
              {BRAND_CONFIG.description}
            </p>
            <div className="pt-2">
              <a
                href={generateGeneralWhatsAppUrl({brandName,whatsappNumber,generalWhatsAppMessage:settings?.generalWhatsAppMessage})}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#6B4226] hover:bg-[#4A2C17] text-white text-xs font-semibold rounded-md transition shadow-sm"
              >
                <MessageSquare className="w-4 h-4" />
                Order on WhatsApp
              </a>
            </div>
          </div>

          {/* Catalog & Future Verticals */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-stone-100 uppercase tracking-wider">
              Collections
            </h3>
            <ul className="space-y-2 text-sm text-stone-400">
              {navigation.length ? navigation.slice(0,5).map(item=><li key={item.id}><Link href={item.href} className="hover:text-white transition">{item.label}</Link></li>) : <><li>
                <Link href="/shop" className="hover:text-white transition">
                  Shop All Items
                </Link>
              </li></>}
              <li>
                <Link href="/shop?category=perfumes" className="hover:text-white transition">
                  Perfumes & Extraits
                </Link>
              </li>
              <li>
                <span className="text-stone-600 flex items-center gap-1.5">
                  Watches <span className="text-[10px] bg-stone-800 px-1.5 py-0.5 rounded text-stone-400">Soon</span>
                </span>
              </li>
              <li>
                <span className="text-stone-600 flex items-center gap-1.5">
                  Corporate Wear <span className="text-[10px] bg-stone-800 px-1.5 py-0.5 rounded text-stone-400">Soon</span>
                </span>
              </li>
            </ul>
          </div>

          {/* Customer Care */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-stone-100 uppercase tracking-wider">
              Customer Support
            </h3>
            <ul className="space-y-2 text-sm text-stone-400">
              <li>
                <Link href="/delivery-returns" className="hover:text-white transition">
                  Delivery & Shipping Fees
                </Link>
              </li>
              <li>
                <Link href="/faq" className="hover:text-white transition">
                  Frequently Asked Questions
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white transition">
                  Contact Customer Care
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-white transition">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-white transition">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact Details */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-stone-100 uppercase tracking-wider">
              Direct Contact
            </h3>
            <p className="text-sm text-stone-400 leading-relaxed">
              {address}
              <br />
              {phoneDisplay}
              <br />
              <a href={`mailto:${email}`} className="hover:text-white underline">
                {email}
              </a>
            </p>
            <p className="text-xs text-stone-500 pt-1">
              {businessHours}
            </p>
          </div>
        </div>

        {/* Bottom Strip: Security & Copyright */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-stone-500">
          <p>
            &copy; {new Date().getFullYear()} {brandName}. All rights reserved.
          </p>

          <div className="flex items-center gap-6">
            <span className="flex items-center gap-1 text-stone-400">
              <Building className="w-4 h-4 text-emerald-500" /> Bank Transfer on Confirmation
            </span>
            <span className="flex items-center gap-1 text-stone-400">
              <Truck className="w-4 h-4 text-brand-500" /> Nationwide Delivery
            </span>
            <span className="flex items-center gap-1 text-stone-400">
              <Clock className="w-4 h-4 text-brand-300" /> Fast Response
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
