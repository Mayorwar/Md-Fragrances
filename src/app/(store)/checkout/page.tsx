"use client";

import React, { useState, useEffect, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  Truck,
  ArrowRight,
  MessageSquare,
  Lock,
  Loader2,
  AlertCircle,
  Building,
  MapPin,
  Sparkles,
} from "lucide-react";
import { useCart } from "@/store/use-cart";
import { formatNaira } from "@/lib/formatters";
import { NIGERIAN_STATES_DEFAULT } from "@/config/states";
import { BRAND_CONFIG } from "@/config/brand";
import { isPaystackEnabled } from "@/config/payment";

interface DeliveryStateItem {
  state: string;
  zone: string;
  fee: number;
  estimatedDays: string;
  isActive: boolean;
}

interface DeliverySettingsMeta {
  enableFreeDelivery: boolean;
  freeDeliveryThreshold: number;
  enablePickup: boolean;
  pickupAddress: string;
  pickupFee: number;
}

export default function CheckoutPage() {
  const { items, subtotal, clearCart } = useCart();
  const router = useRouter();
  const paystackActive = isPaystackEnabled();

  const [activeStates, setActiveStates] = useState<DeliveryStateItem[]>(
    NIGERIAN_STATES_DEFAULT.map((s) => ({ ...s, isActive: true }))
  );
  const [deliverySettings, setDeliverySettings] = useState<DeliverySettingsMeta>({
    enableFreeDelivery: false,
    freeDeliveryThreshold: 100000,
    enablePickup: false,
    pickupAddress: "MD Store Hub, Lagos, Nigeria",
    pickupFee: 0,
  });

  const [isPickup, setIsPickup] = useState(false);

  const [formData, setFormData] = useState({
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    address: "",
    city: "",
    state: "Lagos",
    orderNotes: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Fetch live delivery fees and settings from database on mount
  useEffect(() => {
    async function loadLiveDelivery() {
      try {
        const res = await fetch("/api/delivery-fees");
        const data = await res.json();
        if (data.fees && Array.isArray(data.fees) && data.fees.length > 0) {
          setActiveStates(data.fees);
          // If current selected state is not active, set to first active state
          if (!data.fees.some((s: DeliveryStateItem) => s.state === formData.state)) {
            setFormData((prev) => ({ ...prev, state: data.fees[0].state }));
          }
        }
        if (data.settings) {
          setDeliverySettings(data.settings);
        }
      } catch (err) {
        console.warn("Failed to load live delivery fees, using fallback:", err);
      }
    }
    loadLiveDelivery();
  }, []);

  // Compute live delivery fee
  const deliveryCalculation = useMemo(() => {
    if (isPickup && deliverySettings.enablePickup) {
      return {
        fee: deliverySettings.pickupFee || 0,
        isFree: (deliverySettings.pickupFee || 0) === 0,
        label: "Hub Self-Pickup",
        transit: "Ready in 24 hours",
      };
    }

    if (
      deliverySettings.enableFreeDelivery &&
      subtotal >= deliverySettings.freeDeliveryThreshold
    ) {
      return {
        fee: 0,
        isFree: true,
        label: "Free Delivery",
        transit: "2-4 business days",
      };
    }

    const stateMatch = activeStates.find(
      (s) => s.state.toLowerCase() === formData.state.trim().toLowerCase()
    );
    const fee = stateMatch ? stateMatch.fee : 4500;
    const transit = stateMatch ? stateMatch.estimatedDays : "2-4 business days";

    return {
      fee,
      isFree: false,
      label: formatNaira(fee),
      transit,
    };
  }, [formData.state, isPickup, subtotal, activeStates, deliverySettings]);

  const deliveryFee = deliveryCalculation.fee;
  const grandTotal = subtotal + deliveryFee;

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const processOrder = async (channel: "PAYSTACK" | "WHATSAPP") => {
    if (items.length === 0) {
      setErrorMessage("Your bag is empty. Please add items before checking out.");
      return;
    }

    if (
      !formData.customerName.trim() ||
      !formData.customerPhone.trim() ||
      (!isPickup && (!formData.address.trim() || !formData.city.trim()))
    ) {
      setErrorMessage(
        isPickup
          ? "Please provide your name and phone number for pickup."
          : "Please fill in your name, phone number, address, and city."
      );
      return;
    }

    if (channel === "PAYSTACK" && (!formData.customerEmail || !formData.customerEmail.trim())) {
      setErrorMessage("An email address is required for Paystack payments.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          address: isPickup ? `SELF-PICKUP: ${deliverySettings.pickupAddress}` : formData.address,
          city: isPickup ? "Lagos" : formData.city,
          state: isPickup ? "Lagos" : formData.state,
          isPickup,
          customerEmail: formData.customerEmail.trim() || null,
          paymentChannel: channel,
          items: items.map((i) => ({
            productId: i.productId,
            variantId: i.variantId || null,
            quantity: i.quantity,
          })),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to process order.");
      }

      // If WhatsApp channel
      if (channel === "WHATSAPP") {
        clearCart();
        // Try opening WhatsApp in a new tab/window
        if (typeof window !== "undefined" && result.whatsappUrl) {
          window.open(result.whatsappUrl, "_blank");
        }
        // Redirect current window to order confirmation
        router.push(`/order-confirmation/${result.orderNumber}`);
        return;
      }

      // If Paystack channel
      if (result.authorizationUrl) {
        clearCart();
        window.location.href = result.authorizationUrl;
      } else {
        throw new Error("Unable to initialize Paystack gateway.");
      }
    } catch (err) {
      console.error("Order submission error:", err);
      setErrorMessage(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setIsSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-stone-900 mb-2">Your Bag is Empty</h1>
        <p className="text-sm text-stone-500 mb-6">
          Add items to your shopping bag before proceeding to checkout.
        </p>
        <Link
          href="/shop"
          className="inline-flex px-6 py-2.5 bg-brand text-white font-semibold rounded-md text-sm hover:bg-brand-hover transition"
        >
          Return to Shop
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight">
          Express Checkout
        </h1>
        <p className="text-xs text-stone-500 mt-1">
          {paystackActive
            ? "No password required. Fast checkout with WhatsApp or card."
            : "No password required. Place your order on WhatsApp; pay by bank transfer after confirmation."}
        </p>
      </div>

      {errorMessage && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md flex items-start gap-3 text-red-700 text-sm">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Form Fields: 7 cols */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white p-6 rounded-lg border border-stone-200 shadow-clean space-y-5">
            <div className="flex items-center justify-between pb-2 border-b border-stone-100">
              <h2 className="text-sm font-bold text-stone-900 uppercase tracking-wider flex items-center gap-2">
                <Truck className="w-4 h-4 text-brand" />
                1. Delivery & Fulfillment
              </h2>

              {deliverySettings.enablePickup && (
                <div className="flex items-center p-0.5 bg-stone-100 rounded text-xs">
                  <button
                    type="button"
                    onClick={() => setIsPickup(false)}
                    className={`px-3 py-1 rounded font-medium transition ${
                      !isPickup
                        ? "bg-white text-stone-900 shadow-sm font-bold"
                        : "text-stone-600 hover:text-stone-900"
                    }`}
                  >
                    Door Delivery
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsPickup(true)}
                    className={`px-3 py-1 rounded font-medium transition ${
                      isPickup
                        ? "bg-white text-stone-900 shadow-sm font-bold"
                        : "text-stone-600 hover:text-stone-900"
                    }`}
                  >
                    Self Pickup
                  </button>
                </div>
              )}
            </div>

            {/* Self Pickup Hub Banner */}
            {isPickup && deliverySettings.enablePickup && (
              <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-md text-xs space-y-1">
                <span className="font-bold text-amber-900 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-amber-700" /> Pickup Location (Free of Charge):
                </span>
                <p className="text-amber-800">{deliverySettings.pickupAddress}</p>
                <p className="text-stone-500 text-[11px] pt-1">
                  You will receive an alert on WhatsApp once your package is packed and ready.
                </p>
              </div>
            )}

            {/* Free Shipping Alert if qualified */}
            {!isPickup && deliveryCalculation.isFree && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-md text-xs text-emerald-800 flex items-center gap-2 font-medium">
                <Sparkles className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>Free delivery promo applied to this order!</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  name="customerName"
                  value={formData.customerName}
                  onChange={handleInputChange}
                  placeholder="e.g. Babatunde Adeleke"
                  required
                  className="w-full px-3.5 py-2.5 text-sm rounded-md border border-stone-300 focus:border-brand focus:ring-1 focus:ring-brand outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Phone Number (WhatsApp preferred) *
                </label>
                <input
                  type="tel"
                  name="customerPhone"
                  value={formData.customerPhone}
                  onChange={handleInputChange}
                  placeholder="0801 234 5678"
                  required
                  className="w-full px-3.5 py-2.5 text-sm rounded-md border border-stone-300 focus:border-brand focus:ring-1 focus:ring-brand outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Email Address <span className="text-stone-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="email"
                  name="customerEmail"
                  value={formData.customerEmail}
                  onChange={handleInputChange}
                  placeholder="babatunde@example.com"
                  className="w-full px-3.5 py-2.5 text-sm rounded-md border border-stone-300 focus:border-brand focus:ring-1 focus:ring-brand outline-none"
                />
              </div>

              {!isPickup && (
                <>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Street Address & House / Flat No. *
                    </label>
                    <input
                      type="text"
                      name="address"
                      value={formData.address}
                      onChange={handleInputChange}
                      placeholder="14 Admiralty Way, Lekki Phase 1"
                      required={!isPickup}
                      className="w-full px-3.5 py-2.5 text-sm rounded-md border border-stone-300 focus:border-brand focus:ring-1 focus:ring-brand outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      City / Town *
                    </label>
                    <input
                      type="text"
                      name="city"
                      value={formData.city}
                      onChange={handleInputChange}
                      placeholder="e.g. Lekki / Ikeja / Garki"
                      required={!isPickup}
                      className="w-full px-3.5 py-2.5 text-sm rounded-md border border-stone-300 focus:border-brand focus:ring-1 focus:ring-brand outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      State *
                    </label>
                    <select
                      name="state"
                      value={formData.state}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 text-sm rounded-md border border-stone-300 focus:border-brand focus:ring-1 focus:ring-brand outline-none bg-white font-medium"
                    >
                      {activeStates.map((s) => (
                        <option key={s.state} value={s.state}>
                          {s.state} ({deliveryCalculation.isFree ? "Free" : formatNaira(s.fee)})
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Special Delivery Instructions (Optional)
                </label>
                <textarea
                  name="orderNotes"
                  value={formData.orderNotes}
                  onChange={handleInputChange}
                  rows={2}
                  placeholder="Landmarks, preferred delivery hours, or gate instructions..."
                  className="w-full px-3.5 py-2 text-sm rounded-md border border-stone-300 focus:border-brand focus:ring-1 focus:ring-brand outline-none"
                />
              </div>
            </div>
          </div>

          {/* Payment & Order Submission */}
          <div className="bg-white p-6 rounded-lg border border-stone-200 shadow-clean space-y-4">
            <h2 className="text-sm font-bold text-stone-900 uppercase tracking-wider pb-2 border-b border-stone-100 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#6B4226]" />
              2. Place Order & Payment
            </h2>

            {/* When Paystack is DISABLED: WhatsApp Only Primary Flow */}
            {!paystackActive ? (
              <div className="space-y-4">
                <div className="p-4 bg-emerald-50/70 border border-emerald-200/80 rounded-lg text-xs space-y-1.5">
                  <p className="font-semibold text-emerald-950 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    How WhatsApp Ordering Works:
                  </p>
                  <p className="text-emerald-900 leading-relaxed">
                    Clicking the button below registers your order in our system and opens WhatsApp with your pre-filled cart. You will pay by bank transfer only after we verify your items and confirm delivery arrangements.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => processOrder("WHATSAPP")}
                  disabled={isSubmitting}
                  className="w-full py-4 px-6 bg-[#6B4226] hover:bg-[#4A2C17] text-white rounded-md font-bold text-base flex items-center justify-center gap-2 transition shadow-md disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" /> Registering Order...
                    </>
                  ) : (
                    <>
                      <MessageSquare className="w-5 h-5" /> Place order on WhatsApp ({formatNaira(grandTotal)})
                    </>
                  )}
                </button>
              </div>
            ) : (
              /* When Paystack is ENABLED: Dual Flow */
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => processOrder("PAYSTACK")}
                  disabled={isSubmitting}
                  className="w-full py-4 px-6 bg-brand hover:bg-brand-hover text-white rounded-md font-bold text-base flex items-center justify-center gap-2 transition shadow-md disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" /> Processing...
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" /> Pay with Paystack ({formatNaira(grandTotal)})
                    </>
                  )}
                </button>

                <div className="relative py-2 text-center">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-stone-200" />
                  </div>
                  <span className="relative bg-white px-3 text-xs text-stone-400 uppercase font-semibold">
                    Or alternative option
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => processOrder("WHATSAPP")}
                  disabled={isSubmitting}
                  className="w-full py-3 px-4 bg-stone-50 hover:bg-stone-100 text-stone-800 rounded-md border border-stone-300 font-semibold text-xs flex items-center justify-between transition group"
                >
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-[#6B4226]" />
                    <span>Order via WhatsApp & Pay on Confirmation</span>
                  </div>
                  <div className="text-stone-400 group-hover:text-stone-900 group-hover:translate-x-1 transition">
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Order Summary: 5 cols */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white p-6 rounded-lg border border-stone-200 shadow-clean space-y-4">
            <h2 className="text-sm font-bold text-stone-900 uppercase tracking-wider pb-3 border-b border-stone-100">
              Your Order ({items.length} items)
            </h2>

            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {items.map((item) => (
                <div
                  key={`${item.productId}-${item.variantId || "default"}`}
                  className="flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="relative w-12 h-14 bg-stone-100 rounded overflow-hidden flex-shrink-0">
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        className="object-cover"
                        sizes="48px"
                      />
                    </div>
                    <div>
                      <p className="font-semibold text-stone-900 line-clamp-1">{item.name}</p>
                      <p className="text-stone-500">
                        {item.variantLabel ? `${item.variantLabel} • ` : ""}Qty: {item.quantity}
                      </p>
                    </div>
                  </div>
                  <span className="font-semibold text-stone-900">
                    {formatNaira(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            {/* Price Calculations */}
            <div className="pt-3 border-t border-stone-100 space-y-2 text-sm">
              <div className="flex justify-between text-stone-600">
                <span>Subtotal</span>
                <span className="font-semibold text-stone-900">{formatNaira(subtotal)}</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Delivery ({isPickup ? "Self-Pickup" : formData.state})</span>
                <span className={`font-semibold ${deliveryCalculation.isFree ? "text-emerald-700" : "text-stone-900"}`}>
                  {deliveryCalculation.label}
                </span>
              </div>
              <div className="pt-2 border-t border-stone-200 flex justify-between text-base font-extrabold text-stone-950">
                <span>Total Amount</span>
                <span className="text-brand">{formatNaira(grandTotal)}</span>
              </div>
            </div>

            <div className="p-3 bg-stone-50 rounded text-xs text-stone-500 space-y-1">
              <p className="flex items-center gap-1.5 font-medium text-stone-700">
                <Building className="w-4 h-4 text-stone-700" />
                Pay by Bank Transfer After Confirmation
              </p>
              <p>
                Our team reviews every order and provides verified banking details directly on WhatsApp before dispatch.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
