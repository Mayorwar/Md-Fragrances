"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Layers,
  ShoppingBag,
  Truck,
  Settings,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: Layers },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { href: "/admin/delivery-fees", label: "Delivery Fees", icon: Truck },
  {
    href: "/admin/settings",
    label: "Store Settings",
    icon: Settings,
    alsoMatch: ["/admin/homepage", "/admin/navigation", "/admin/brand", "/admin/pages"],
  },
];

export function AdminSidebarNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Admin Navigation" className="p-3.5 space-y-1 text-xs font-semibold">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = item.exact
          ? pathname === item.href
          : pathname === item.href ||
            pathname.startsWith(`${item.href}/`) ||
            Boolean(item.alsoMatch?.some((p) => pathname === p || pathname.startsWith(`${p}/`)));

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition ${
              active
                ? "bg-[#6B4226] text-white shadow-sm"
                : "text-stone-300 hover:bg-white/10 hover:text-white"
            }`}
          >
            <Icon className={`w-4 h-4 ${active ? "text-white" : "text-brand-500"}`} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
