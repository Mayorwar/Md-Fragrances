import React from "react";
import Link from "next/link";
import { getAdminSession } from "@/lib/auth";
import { BRAND_CONFIG } from "@/config/brand";
import { getCMS, DEFAULT_BRAND } from "@/lib/cms";
import { getSiteSettings } from "@/lib/settings";
import { ExternalLink } from "lucide-react";
import { AdminLogoutButton } from "@/components/admin/AdminLogoutButton";
import { AdminSidebarNav } from "@/components/admin/AdminSidebarNav";

export const metadata = {
  title: "Admin Dashboard",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getAdminSession();

  // If not logged in, render child (login page; middleware protects other /admin routes)
  if (!session) {
    return <div className="min-h-screen bg-stone-100">{children}</div>;
  }

  const [settings, brand] = await Promise.all([
    getSiteSettings().catch(() => null),
    getCMS("cms_brand", DEFAULT_BRAND).catch(() => DEFAULT_BRAND),
  ]);
  const storeName = brand?.name || settings?.brandName || BRAND_CONFIG.name;

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col md:flex-row">
      {/* Compact Sidebar Navigation (6 Essential Sections) */}
      <aside className="w-full md:w-60 bg-[#2B1A10] text-stone-200 flex-shrink-0 flex flex-col justify-between border-r border-white/10">
        <div>
          <div className="p-5 border-b border-white/10">
            <Link href="/admin" className="block">
              <span className="font-heading font-extrabold text-lg text-white tracking-tight">
                {storeName}
              </span>
              <span className="text-[10px] uppercase font-bold tracking-[0.18em] text-brand-200/80 block mt-0.5">
                Admin Console
              </span>
            </Link>
          </div>

          <AdminSidebarNav />
        </div>

        <div className="p-3.5 border-t border-white/10 space-y-1.5 text-xs">
          <Link
            href="/"
            target="_blank"
            className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-stone-300 hover:text-white hover:bg-white/10 transition"
          >
            <span>View Live Storefront</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <AdminLogoutButton />
        </div>
      </aside>

      {/* Main Content Pane */}
      <main className="flex-1 p-5 sm:p-8 lg:p-10 overflow-y-auto">
        <div className="max-w-5xl mx-auto">{children}</div>
      </main>
    </div>
  );
}
