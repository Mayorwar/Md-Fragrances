import React from "react";
import { Truck, Building, RefreshCw, MessageSquare } from "lucide-react";
import { BRAND_CONFIG } from "@/config/brand";

export function TrustStrip() {
  const perks = [
    {
      icon: Truck,
      title: "Nationwide Delivery",
      description: "Fast, insured bottle delivery across all 36 Nigerian states & FCT.",
    },
    {
      icon: Building,
      title: "Pay on Confirmation",
      description: "Pay securely by bank transfer after we confirm your order on WhatsApp.",
    },
    {
      icon: RefreshCw,
      title: `${BRAND_CONFIG.features.returnWindowDays}-Day Returns`,
      description: "Hassle-free exchanges on unopened, factory-sealed bottles within 7 days.",
    },
    {
      icon: MessageSquare,
      title: "Personal Scent Concierge",
      description: "Direct WhatsApp confirmation, scent guidance, and dispatch tracking.",
    },
  ];

  return (
    <section className="py-10 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {perks.map((perk, index) => {
            const Icon = perk.icon;
            return (
              <div
                key={index}
                className="flex items-start gap-3.5 p-4 sm:p-5 rounded-2xl liquid-glass-card"
              >
                <div className="p-2.5 rounded-xl bg-gradient-to-br from-[#6B4226] to-[#4A2C17] text-brand-100 shadow-sm flex-shrink-0 ring-1 ring-white/25">
                  <Icon className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-stone-900">
                    {perk.title}
                  </h3>
                  <p className="text-xs text-stone-600 mt-1 leading-relaxed">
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
