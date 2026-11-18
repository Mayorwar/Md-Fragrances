"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ShoppingBag, Search, Menu, X, ArrowRight } from "lucide-react";
import { BRAND_CONFIG } from "@/config/brand";
import { useCart } from "@/store/use-cart";
import { useRouter } from "next/navigation";
import type { SiteSettingsData } from "@/lib/settings";
import { formatNaira } from "@/lib/formatters";
import { generateGeneralWhatsAppUrl } from "@/lib/whatsapp";

interface HeaderProps {
  settings?: SiteSettingsData;
  navigation?: {id:string;label:string;href:string;order:number;visible:boolean}[];
  logo?: string;
}

export function Header({ settings, navigation = [], logo }: HeaderProps) {
  const { totalCount, openCart } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const router = useRouter();

  const brandName = settings?.brandName || BRAND_CONFIG.name;
  const whatsappNumber = settings?.whatsappNumber || BRAND_CONFIG.contact.whatsappNumber;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchOpen(false);
    }
  };

  return (
    <>
      {/* Top Announcement Strip */}
      <div className="bg-[#2B1A10] text-stone-200 text-xs py-2 px-4 border-b border-stone-800">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <p className="hidden sm:block text-stone-400">
            Nationwide delivery across Nigeria • Express Lagos dispatch
          </p>
          <div className="flex items-center gap-4 text-center sm:text-right w-full sm:w-auto justify-center sm:justify-end">
            <span className="text-stone-300">
              {settings?.enableFreeDelivery
                ? `Orders over ${formatNaira(settings.freeDeliveryThreshold)} ship free nationwide`
                : "Nationwide delivery across all 36 states & FCT"}
            </span>
            <span className="hidden md:inline text-stone-600">|</span>
            <a
              href={generateGeneralWhatsAppUrl({brandName,whatsappNumber,generalWhatsAppMessage:settings?.generalWhatsAppMessage})}
              target="_blank"
              rel="noopener noreferrer"
              className="text-brand-200 hover:text-white transition flex items-center gap-1 font-medium"
            >
              Order on WhatsApp <ArrowRight className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>

      {/* Main Navigation Header */}
      <header className="sticky top-0 z-40 glass-panel border-b border-[#E8DDD2]/80 transition">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 md:h-20">
            {/* Mobile Menu Button */}
            <div className="flex items-center md:hidden">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 text-gray-700 hover:text-gray-900 rounded-md focus:outline-none"
                aria-label="Toggle Navigation Menu"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>

            {/* Brand Logo / Text */}
            <div className="flex items-center">
              <Link href="/" className="group flex flex-col">
                {logo ? <img src={logo} alt={brandName} className="max-h-12 max-w-40 object-contain"/> : <span className="font-heading font-extrabold text-xl sm:text-2xl tracking-tight text-gray-950 group-hover:text-brand transition">
                  {brandName}
                </span>}
                <span className="text-[10px] uppercase tracking-widest text-gray-400 font-semibold -mt-1">
                  Nigeria
                </span>
              </Link>
            </div>

            {/* Desktop Navigation Links */}
            <nav className="hidden md:flex items-center space-x-8 text-sm font-medium text-gray-700">
              {(navigation.length ? navigation : [{id:"shop",label:"Shop All",href:"/shop"},{id:"about",label:"Our Story",href:"/about"}]).map(item=><Link key={item.id} href={item.href} className="hover:text-brand transition">{item.label}</Link>)}
            </nav>

            {/* Actions: Search, Admin, Bag */}
            <div className="flex items-center gap-2 sm:gap-4">
              {/* Search Toggle */}
              <button
                onClick={() => setSearchOpen(!searchOpen)}
                className="p-2 text-gray-600 hover:text-gray-900 rounded-full hover:bg-gray-100 transition"
                aria-label="Search items"
              >
                <Search className="w-5 h-5" />
              </button>

              {/* Shopping Bag Trigger */}
              <button
                onClick={openCart}
                className="relative p-2 text-gray-800 hover:text-brand rounded-full hover:bg-stone-50 transition"
                aria-label="Open Shopping Bag"
              >
                <ShoppingBag className="w-5 h-5" />
                {totalCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-brand text-white text-[11px] font-bold rounded-full w-5 h-5 flex items-center justify-center shadow-sm">
                    {totalCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Collapsible Search Bar */}
        {searchOpen && (
          <div className="border-t border-gray-100 bg-stone-50 px-4 py-3 sm:px-6">
            <form onSubmit={handleSearchSubmit} className="max-w-3xl mx-auto flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-3 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search fragrances by name, notes (e.g. Oud, Rose, Citrus)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-gray-300 rounded-md focus:border-brand focus:ring-1 focus:ring-brand outline-none"
                  autoFocus
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2 bg-gray-900 hover:bg-black text-white text-sm font-medium rounded-md transition"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-2 text-gray-500 hover:text-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </form>
          </div>
        )}

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-gray-200 bg-white px-4 pt-3 pb-6 space-y-3">
            <div className="space-y-1">
              {(navigation.length ? navigation : [{id:"shop",label:"Shop All",href:"/shop"}]).map(item=><Link key={item.id} href={item.href} onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2 rounded-md text-base font-medium text-gray-900 hover:bg-stone-50">{item.label}</Link>)}
              <Link
                href="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-md text-sm font-medium text-stone-500 hover:bg-stone-50"
              >
                Admin Portal
              </Link>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
