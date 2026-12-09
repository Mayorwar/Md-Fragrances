import React from "react";
import { formatNaira } from "@/lib/formatters";
import { BRAND_CONFIG } from "@/config/brand";
import { Truck, RotateCcw, ShieldCheck, MapPin, Sparkles } from "lucide-react";
import { getAllDeliveryFees } from "@/lib/delivery";
import { getSiteSettings } from "@/lib/settings";
import { getCMS, DEFAULT_PAGES } from "@/lib/cms";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Delivery & Returns",
  description: "Nationwide Nigerian shipping schedules, state delivery rates, and return policy.",
};

export default async function DeliveryReturnsPage() {
  const [fees, settings, pages] = await Promise.all([
    getAllDeliveryFees(),
    getSiteSettings(),
    getCMS<Record<string, any>>("cms_pages", DEFAULT_PAGES),
  ]);
  const cmsDoc = pages?.["delivery-returns"];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      {/* Header / CMS Content Card (Single H1 — no duplicate headings) */}
      <div className="liquid-glass rounded-3xl p-7 sm:p-9">
        {cmsDoc?.published && cmsDoc?.content ? (
          <article
            className="cms-prose max-w-none"
            dangerouslySetInnerHTML={{ __html: cmsDoc.content }}
          />
        ) : (
          <div>
            <h1 className="text-3xl font-extrabold text-stone-900 tracking-tight">
              Delivery & Returns
            </h1>
            <p className="text-sm text-stone-600 mt-1.5">
              Complete shipping rates and timelines across all 36 Nigerian states and the FCT.
            </p>
          </div>
        )}
      </div>

      {/* Special Delivery Rules Banners */}
      {(settings.enableFreeDelivery || settings.enablePickup) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {settings.enableFreeDelivery && (
            <div className="p-5 bg-emerald-50/85 backdrop-blur-md border border-emerald-200/80 rounded-2xl flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
              <div>
                <strong className="text-emerald-950 font-bold text-xs block">
                  Free Nationwide Delivery
                </strong>
                <p className="text-emerald-800 text-xs mt-0.5">
                  Orders over {formatNaira(settings.freeDeliveryThreshold)} automatically qualify for free shipping.
                </p>
              </div>
            </div>
          )}

          {settings.enablePickup && (
            <div className="p-5 bg-amber-50/85 backdrop-blur-md border border-amber-200/80 rounded-2xl flex items-start gap-3">
              <MapPin className="w-5 h-5 text-amber-700 flex-shrink-0 mt-0.5" />
              <div>
                <strong className="text-amber-950 font-bold text-xs block">
                  Hub Self-Pickup Available
                </strong>
                <p className="text-amber-800 text-xs mt-0.5">
                  Pickup free of charge at: {settings.pickupAddress}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Highlights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="p-5 liquid-glass-card rounded-2xl space-y-2">
          <div className="w-10 h-10 rounded-xl bg-[#6B4226]/10 text-brand flex items-center justify-center">
            <Truck className="w-5 h-5" />
          </div>
          <h2 className="text-sm font-bold text-stone-900">Swift Dispatch</h2>
          <p className="text-xs text-stone-600 leading-relaxed">
            Orders confirmed before 1:00 PM WAT on weekdays dispatch the same day from our hub.
          </p>
        </div>

        <div className="p-5 liquid-glass-card rounded-2xl space-y-2">
          <div className="w-10 h-10 rounded-xl bg-[#6B4226]/10 text-brand flex items-center justify-center">
            <RotateCcw className="w-5 h-5" />
          </div>
          <h2 className="text-sm font-bold text-stone-900">7-Day Return Policy</h2>
          <p className="text-xs text-stone-600 leading-relaxed">
            Perfume bottles in original, unopened packaging with intact factory seals can be returned within 7 days.
          </p>
        </div>

        <div className="p-5 liquid-glass-card rounded-2xl space-y-2">
          <div className="w-10 h-10 rounded-xl bg-[#6B4226]/10 text-brand flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h2 className="text-sm font-bold text-stone-900">Insured Glass Packaging</h2>
          <p className="text-xs text-stone-600 leading-relaxed">
            Fragrance glass bottles are double-boxed with protective cushioning to prevent transit breakage.
          </p>
        </div>
      </div>

      {/* State Shipping Rates Table */}
      <div className="liquid-glass rounded-3xl overflow-hidden space-y-4 p-6 sm:p-7">
        <h2 className="text-base font-extrabold text-stone-900">
          Shipping Rates & Delivery Times by State
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-stone-200/80 text-stone-500 uppercase font-bold">
                <th className="py-3">State</th>
                <th className="py-3">Geopolitical Zone</th>
                <th className="py-3">Estimated Transit</th>
                <th className="py-3 text-right">Standard Fee</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200/50 text-stone-700">
              {fees
                .filter((item) => item.isActive)
                .map((item) => (
                  <tr
                    key={item.state}
                    className="hover:bg-white/50 transition"
                  >
                    <td className="py-3 font-semibold text-stone-900">{item.state}</td>
                    <td className="py-3 text-stone-500">{item.zone}</td>
                    <td className="py-3">{item.estimatedDays}</td>
                    <td className="py-3 text-right font-bold text-stone-900">
                      {item.isActive ? formatNaira(item.fee) : "—"}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
