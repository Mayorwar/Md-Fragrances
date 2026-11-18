import React from "react";
import { CMSPage } from "@/components/storefront/CMSPage";
import { formatNaira } from "@/lib/formatters";
import { BRAND_CONFIG } from "@/config/brand";
import { Truck, RotateCcw, ShieldCheck, MapPin, Sparkles } from "lucide-react";
import { getAllDeliveryFees } from "@/lib/delivery";
import { getSiteSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export const metadata = {
  title: `Delivery & Returns | ${BRAND_CONFIG.name}`,
  description: "Nationwide Nigerian shipping schedules, state delivery rates, and return policy.",
};

export default async function DeliveryReturnsPage() {
  const [fees, settings] = await Promise.all([
    getAllDeliveryFees(),
    getSiteSettings(),
  ]);
  const cmsPage = await CMSPage({slug:"delivery-returns"});

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
      {cmsPage}
      <div>
        <h1 className="text-3xl font-extrabold text-stone-900 tracking-tight">
          Delivery & Returns
        </h1>
        <p className="text-sm text-stone-500 mt-1">
          Complete shipping rates and timelines across all 36 Nigerian states and the FCT.
        </p>
      </div>

      {/* Special Delivery Rules Banners */}
      {(settings.enableFreeDelivery || settings.enablePickup) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {settings.enableFreeDelivery && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg flex items-start gap-3">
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
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3">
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
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-5 bg-white rounded-lg border border-stone-200 shadow-clean space-y-2">
          <Truck className="w-5 h-5 text-brand" />
          <h3 className="text-sm font-bold text-stone-900">Swift Dispatch</h3>
          <p className="text-xs text-stone-600">
            Orders placed before 1:00 PM WAT on weekdays dispatch the same day from our facility.
          </p>
        </div>

        <div className="p-5 bg-white rounded-lg border border-stone-200 shadow-clean space-y-2">
          <RotateCcw className="w-5 h-5 text-brand" />
          <h3 className="text-sm font-bold text-stone-900">7-Day Return Policy</h3>
          <p className="text-xs text-stone-600">
            Items in original, unopened packaging with intact seals can be returned within 7 days.
          </p>
        </div>

        <div className="p-5 bg-white rounded-lg border border-stone-200 shadow-clean space-y-2">
          <ShieldCheck className="w-5 h-5 text-brand" />
          <h3 className="text-sm font-bold text-stone-900">Insured Packaging</h3>
          <p className="text-xs text-stone-600">
            Fragrance glass bottles are double-boxed with impact cushioning to prevent transit breakage.
          </p>
        </div>
      </div>

      {/* State Shipping Rates Table */}
      <div className="bg-white rounded-lg border border-stone-200 shadow-clean overflow-hidden space-y-4 p-6">
        <h2 className="text-base font-bold text-stone-900">
          Shipping Rates & Delivery Times by State
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-stone-200 text-stone-400 uppercase font-semibold">
                <th className="py-2.5">State</th>
                <th className="py-2.5">Geopolitical Zone</th>
                <th className="py-2.5">Estimated Transit</th>
                <th className="py-2.5 text-right">Standard Fee</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 text-stone-700">
              {fees.filter((item) => item.isActive).map((item) => (
                <tr
                  key={item.state}
                  className={`hover:bg-stone-50 transition ${
                    !item.isActive ? "opacity-50 bg-stone-50" : ""
                  }`}
                >
                  <td className="py-2.5 font-semibold text-stone-900 flex items-center gap-2">
                    {item.state}
                    {!item.isActive && (
                      <span className="text-[10px] bg-stone-200 text-stone-600 px-1.5 py-0.2 rounded font-normal">
                        Temporarily Closed
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 text-stone-500">{item.zone}</td>
                  <td className="py-2.5">{item.estimatedDays}</td>
                  <td className="py-2.5 text-right font-bold text-stone-900">
                    {item.isActive ? formatNaira(item.fee) : "â€”"}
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
