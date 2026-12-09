"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ShoppingBag, Search, Menu, X, ArrowRight } from "lucide-react";
import { BRAND_CONFIG } from "@/config/brand";
import { useCart } from "@/store/use-cart";
import { usePathname, useRouter } from "next/navigation";
import type { SiteSettingsData } from "@/lib/settings";
import { formatNaira } from "@/lib/formatters";
import { generateGeneralWhatsAppUrl } from "@/lib/whatsapp";

interface HeaderProps {
  settings?: SiteSettingsData;
  navigation?: { id: string; label: string; href: string; order: number; visible: boolean }[];
  logo?: string;
}

export function Header({ settings, navigation = [], logo }: HeaderProps) {
  const { totalCount, openCart } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const router = useRouter();
  const pathname = usePathname();

  const brandName = settings?.brandName || BRAND_CONFIG.name;
  const whatsappNumber = settings?.whatsappNumber || BRAND_CONFIG.contact.whatsappNumber;

  const navItems = navigation.length
    ? navigation
    : [
        { id: "shop", label: "Shop All", href: "/shop", order: 0, visible: true },
        { id: "about", label: "Our Story", href: "/about", order: 1, visible: true },
        { id: "contact", label: "Contact", href: "/contact", order: 2, visible: true },
      ];

  const isActiveLink = (href: string) => {
    const [cleanPath, queryStr] = href.split("?");
    if (cleanPath === "/") return pathname === "/";
    if (cleanPath === "/shop" && queryStr) {
      const cat = new URLSearchParams(queryStr).get("category");
      if (cat && pathname.toLowerCase() === `/shop/${cat.toLowerCase()}`) {
        return true;
      }
      return false;
    }
    if (cleanPath === "/shop") {
      return pathname === "/shop";
    }
    return pathname === cleanPath || pathname.startsWith(`${cleanPath}/`);
  };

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
      <div className="bg-[#2B1A10] text-stone-200 text-xs py-2 px-4 border-b border-white/10">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <p className="hidden sm:block text-stone-300/90">
            Fine Perfumery • Nationwide delivery across Nigeria
          </p>
          <div className="flex items-center gap-4 text-center sm:text-right w-full sm:w-auto justify-center sm:justify-end">
            <span className="text-stone-200/90">
              {settings?.enableFreeDelivery
                ? `Orders over ${formatNaira(settings.freeDeliveryThreshold)} ship free nationwide`
                : "Express Lagos dispatch • All 36 states & FCT"}
            </span>
            <span className="hidden md:inline text-white/20">|</span>
            <a
              href={generateGeneralWhatsAppUrl({
                brandName,
                whatsappNumber,
                generalWhatsAppMessage: settings?.generalWhatsAppMessage,
              })}
              target="_blank"
              rel="noopener noreferrer"
              className="text-brand-100 hover:text-white transition flex items-center gap-1 font-semibold"
            >
              Order on WhatsApp <ArrowRight className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>

      {/* Main Liquid Glass Navigation Header */}
      <header className="sticky top-0 z-40 liquid-glass border-x-0 border-t-0 transition">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 md:h-20">
            {/* Mobile Menu Button */}
            <div className="flex items-center md:hidden">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2.5 text-stone-800 hover:text-brand rounded-full liquid-glass-pill focus:outline-none transition"
                aria-label="Toggle Navigation Menu"
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>

            {/* Brand Logo + Luxury Wordmark Side-by-Side */}
            <div className="flex items-center">
              <Link href="/" className="group flex items-center gap-2.5 sm:gap-3">
                {logo && (
                  <img
                    src={logo}
                    alt={brandName}
                    className="h-9 sm:h-11 w-auto max-w-28 rounded-lg object-contain flex-shrink-0"
                  />
                )}
                <span className="font-heading font-extrabold text-lg sm:text-2xl tracking-tight text-stone-950 group-hover:text-brand transition leading-none whitespace-nowrap">
                  {brandName}
                </span>
              </Link>
            </div>

            {/* Desktop Liquid Glass Navigation Links */}
            <nav
              aria-label="Primary Navigation"
              className="hidden md:flex items-center gap-1 p-1.5 rounded-full liquid-glass-subtle"
            >
              {navItems.map((item) => {
                const active = isActiveLink(item.href);
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 ${
                      active
                        ? "bg-[#6B4226] text-white shadow-sm"
                        : "text-stone-700 hover:text-brand hover:bg-white/60"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            {/* Actions: Search & Bag */}
            <div className="flex items-center gap-2 sm:gap-2.5">
              <button
                type="button"
                onClick={() => setSearchOpen(!searchOpen)}
                className="p-2.5 text-stone-700 hover:text-brand rounded-full liquid-glass-pill transition"
                aria-label="Search fragrances"
                aria-expanded={searchOpen}
              >
                <Search className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>

              <button
                type="button"
                onClick={openCart}
                className="relative p-2.5 text-stone-800 hover:text-brand rounded-full liquid-glass-pill transition"
                aria-label="Open Shopping Bag"
              >
                <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5" />
                {totalCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-[#6B4226] text-white text-[10px] font-bold rounded-full min-w-5 h-5 px-1 flex items-center justify-center shadow-sm ring-2 ring-[#FFFDFA]">
                    {totalCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Collapsible Liquid Glass Search Bar */}
        {searchOpen && (
          <div className="border-t border-stone-200/70 bg-white/55 backdrop-blur-xl px-4 py-3.5 sm:px-6">
            <form onSubmit={handleSearchSubmit} className="max-w-3xl mx-auto flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-3 w-4 h-4 text-stone-400" />
                <input
                  type="text"
                  placeholder="Search fragrances by name or notes (e.g. Oud, Amber, Vanilla, Rose)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-sm liquid-glass-input rounded-full outline-none"
                  autoFocus
                />
              </div>
              <button
                type="submit"
                className="px-5 py-2.5 liquid-glass-button text-white text-xs sm:text-sm font-semibold rounded-full transition"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-2.5 text-stone-500 hover:text-stone-800 rounded-full liquid-glass-pill transition"
                aria-label="Close search bar"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}

        {/* Mobile Liquid Glass Navigation Sheet */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-stone-200/70 bg-[#FFFDFA]/92 backdrop-blur-2xl px-4 pt-3 pb-6 space-y-2 shadow-elevated">
            <nav aria-label="Mobile Navigation" className="space-y-1">
              {navItems.map((item) => {
                const active = isActiveLink(item.href);
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`block px-4 py-2.5 rounded-2xl text-sm font-semibold transition ${
                      active
                        ? "bg-[#6B4226] text-white shadow-sm"
                        : "text-stone-800 hover:bg-stone-100/80"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        )}
      </header>
    </>
  );
}
