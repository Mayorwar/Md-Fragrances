import React from "react";
import { Truck, Building, RefreshCw, MessageSquare } from "lucide-react";
import { BRAND_CONFIG } from "@/config/brand";

export function TrustStrip() {
  const perks = [
    {
      icon: Truck,
      title: "Nationwide Delivery",
      description: "Fast, tracked delivery across all 36 Nigerian states & FCT.",
    },
    {
      icon: Building,
      title: "Pay on Confirmation",
      description: "Pay by bank transfer after we confirm your order on WhatsApp.",
    },
    {
      icon: RefreshCw,
      title: `${BRAND_CONFIG.features.returnWindowDays}-Day Returns`,
      description: "Hassle-free exchanges on unopened items within 7 days.",
    },
    {
      icon: MessageSquare,
      title: "Order on WhatsApp",
      description: "Direct personal confirmation and instant dispatch tracking.",
    },
  ];

  return (
    <section className="bg-stone-100/70 border-y border-stone-200 py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {perks.map((perk, index) => {
            const Icon = perk.icon;
            return (
              <div
                key={index}
                className="flex items-start gap-3.5 p-3 rounded-lg bg-white/60 border border-stone-200/60"
              >
                <div className="p-2.5 rounded-md bg-stone-900 text-stone-100 flex-shrink-0">
                  <Icon className="w-5 h-5 text-brand-500" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-gray-900">
                    {perk.title}
                  </h4>
                  <p className="text-xs text-gray-500 mt-0.5 leading-snug">
                    {perk.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
