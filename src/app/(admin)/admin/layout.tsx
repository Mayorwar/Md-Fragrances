import React from "react";
import Link from "next/link";
import { getAdminSession } from "@/lib/auth";
import { BRAND_CONFIG } from "@/config/brand";
import {
  LayoutDashboard,
  Package,
  Layers,
  ShoppingBag,
  Truck,
  Settings,
  ExternalLink,
  LogOut,
  ShieldAlert,
  FileText,
  Palette,
  Menu as MenuIcon,
} from "lucide-react";
import { AdminLogoutButton } from "@/components/admin/AdminLogoutButton";

export const metadata = {
  title: `Admin Dashboard | ${BRAND_CONFIG.name}`,
  robots: { index: false, follow: false },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getAdminSession();

  // If not logged in, render child (which will be the login page)
  if (!session) {
    return <div className="min-h-screen bg-stone-100">{children}</div>;
  }

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col md:flex-row">
      {/* Sidebar Navigation */}
      <aside className="w-full md:w-64 bg-stone-900 text-stone-200 flex-shrink-0 flex flex-col justify-between border-r border-stone-800">
        <div>
          {/* Admin Header */}
          <div className="p-6 border-b border-stone-800">
            <Link href="/admin" className="block">
              <span className="font-heading font-extrabold text-lg text-white tracking-tight">
                {BRAND_CONFIG.name}
              </span>
              <span className="text-[10px] uppercase font-bold tracking-widest text-brand block mt-0.5">
                Admin Console
              </span>
            </Link>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1 text-xs font-semibold">
            <Link
              href="/admin"
              className="flex items-center gap-3 px-3 py-2.5 rounded-md hover:bg-stone-800 text-stone-300 hover:text-white transition"
            >
              <LayoutDashboard className="w-4 h-4 text-brand" /> Dashboard Overview
            </Link>
            <Link
              href="/admin/products"
              className="flex items-center gap-3 px-3 py-2.5 rounded-md hover:bg-stone-800 text-stone-300 hover:text-white transition"
            >
              <Package className="w-4 h-4 text-brand" /> Products & Variants
            </Link>
            <Link
              href="/admin/categories"
              className="flex items-center gap-3 px-3 py-2.5 rounded-md hover:bg-stone-800 text-stone-300 hover:text-white transition"
            >
              <Layers className="w-4 h-4 text-brand" /> Category Manager
            </Link>
            <Link
              href="/admin/orders"
              className="flex items-center gap-3 px-3 py-2.5 rounded-md hover:bg-stone-800 text-stone-300 hover:text-white transition"
            >
              <ShoppingBag className="w-4 h-4 text-brand" /> Orders Pipeline
            </Link>
            <Link
              href="/admin/delivery-fees"
              className="flex items-center gap-3 px-3 py-2.5 rounded-md hover:bg-stone-800 text-stone-300 hover:text-white transition"
            >
              <Truck className="w-4 h-4 text-brand" /> State Shipping Rates
            </Link>
            <Link
              href="/admin/settings"
              className="flex items-center gap-3 px-3 py-2.5 rounded-md hover:bg-stone-800 text-stone-300 hover:text-white transition"
            >
              <Settings className="w-4 h-4 text-brand" /> Hero & Site Settings
            </Link>
            <Link href="/admin/homepage" className="flex items-center gap-3 px-3 py-2.5 rounded-md hover:bg-stone-800 text-stone-300 hover:text-white"><LayoutDashboard className="w-4 h-4 text-brand"/> Homepage</Link>
            <Link href="/admin/navigation" className="flex items-center gap-3 px-3 py-2.5 rounded-md hover:bg-stone-800 text-stone-300 hover:text-white"><MenuIcon className="w-4 h-4 text-brand"/> Navigation</Link>
            <Link href="/admin/brand" className="flex items-center gap-3 px-3 py-2.5 rounded-md hover:bg-stone-800 text-stone-300 hover:text-white"><Palette className="w-4 h-4 text-brand"/> Brand & Appearance</Link>
            <Link href="/admin/pages" className="flex items-center gap-3 px-3 py-2.5 rounded-md hover:bg-stone-800 text-stone-300 hover:text-white"><FileText className="w-4 h-4 text-brand"/> Pages</Link>
          </nav>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-stone-800 space-y-2 text-xs">
          <Link
            href="/"
            target="_blank"
            className="flex items-center justify-between px-3 py-2 rounded text-stone-400 hover:text-white hover:bg-stone-800 transition"
          >
            <span>View Public Storefront</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <AdminLogoutButton />
        </div>
      </aside>

      {/* Main Content Pane */}
      <main className="flex-1 p-6 sm:p-10 overflow-y-auto">
        <div className="max-w-6xl mx-auto">{children}</div>
      </main>
    </div>
  );
}
