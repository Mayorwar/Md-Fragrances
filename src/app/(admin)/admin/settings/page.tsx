"use client";

import React, { useState, useEffect } from "react";
import {
  Settings,
  Save,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Phone,
  MessageSquare,
  Mail,
  MapPin,
  Truck,
  Building,
  Share2,
  Sparkles,
} from "lucide-react";
import { DEFAULT_SITE_SETTINGS, type SiteSettingsData } from "@/lib/settings";
import { formatNaira } from "@/lib/formatters";

export default function AdminSettingsPage() {
  const [formData, setFormData] = useState<SiteSettingsData>(DEFAULT_SITE_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/settings");
      const data = await res.json();
      if (data.settings) {
        setFormData(data.settings);
      }
    } catch (e) {
      console.error("Failed to load settings:", e);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target;
    if (type === "checkbox") {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData((prev) => ({ ...prev, [name]: checked }));
    } else if (type === "number") {
      setFormData((prev) => ({ ...prev, [name]: Number(value) }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccessMessage(null);
    setErrorMessage(null);

    // Client-side validations
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.supportEmail)) {
      setErrorMessage("Please enter a valid support email address (e.g. mayorsdeck83@gmail.com).");
      setSaving(false);
      return;
    }

    const phoneDigits = formData.supportPhone.replace(/\D/g, "");
    if (phoneDigits.length < 10) {
      setErrorMessage("Please enter a valid Nigerian phone number for support.");
      setSaving(false);
      return;
    }

    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to update settings.");
      }

      if (data.settings) {
        setFormData(data.settings);
      }

      setSuccessMessage("Site settings updated successfully! All pages and links updated live.");
      setTimeout(() => setSuccessMessage(null), 5000);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Error saving settings.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-16 text-center text-stone-500 text-xs flex items-center justify-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-brand" />
        Loading central site settings from database...
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-8">
      <div className="flex items-start justify-between gap-4">
        <div>
        <h1 className="text-2xl font-bold text-stone-900 tracking-tight">
          Central Site Settings
        </h1>
        <p className="text-xs text-stone-500 mt-1">
          Manage brand identity, customer care channels, WhatsApp ordering links, delivery policies, and bank transfer credentials. Changes update live across the entire storefront.
        </p>
        </div>
        <a href="/" target="_blank" rel="noreferrer" className="text-sm underline text-brand">Preview ↗</a>
      </div>

      {successMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-md text-xs text-emerald-800 flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-md text-xs text-red-700 flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6 text-xs">
        {/* 1. Brand & Contact Details */}
        <div className="bg-white p-6 rounded-lg border border-stone-200 shadow-clean space-y-4">
          <h2 className="text-sm font-bold text-stone-900 uppercase tracking-wider pb-2 border-b border-stone-100 flex items-center gap-2">
            <Phone className="w-4 h-4 text-brand" />
            1. Brand & Customer Support Channels
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Store / Brand Name *
              </label>
              <input
                type="text"
                required
                name="brandName"
                value={formData.brandName}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-stone-300 rounded outline-none focus:border-brand"
              />
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Store Tagline
              </label>
              <input
                type="text"
                name="tagline"
                value={formData.tagline}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-stone-300 rounded outline-none focus:border-brand"
              />
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Support Email Address *
              </label>
              <input
                type="email"
                required
                name="supportEmail"
                value={formData.supportEmail}
                onChange={handleInputChange}
                placeholder="mayorsdeck83@gmail.com"
                className="w-full px-3 py-2 border border-stone-300 rounded outline-none focus:border-brand font-mono"
              />
              <span className="text-[11px] text-stone-400 mt-1 block">
                Used in footer, contact page, and JSON-LD structured data.
              </span>
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Support Phone Number (Display) *
              </label>
              <input
                type="text"
                required
                name="supportPhone"
                value={formData.supportPhone}
                onChange={handleInputChange}
                placeholder="+234 913 866 7359"
                className="w-full px-3 py-2 border border-stone-300 rounded outline-none focus:border-brand font-mono"
              />
              <span className="text-[11px] text-stone-400 mt-1 block">
                Rendered on header, contact card, and footer.
              </span>
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                WhatsApp Order Line *
              </label>
              <input
                type="text"
                required
                name="whatsappNumber"
                value={formData.whatsappNumber}
                onChange={handleInputChange}
                placeholder="+234 913 866 7359 or 2349138667359"
                className="w-full px-3 py-2 border border-stone-300 rounded outline-none focus:border-brand font-mono"
              />
              <span className="text-[11px] text-emerald-700 mt-1 block">
                Auto-converts to wa.me format: <strong>2349138667359</strong> (digits only, no + or spaces).
              </span>
            </div>

            <label className="block font-semibold text-stone-700 sm:col-span-2">
              General WhatsApp message
              <textarea rows={2} name="generalWhatsAppMessage" value={formData.generalWhatsAppMessage} onChange={handleInputChange} className="mt-1 w-full px-3 py-2 border border-stone-300 rounded outline-none focus:border-brand font-normal" />
              <span className="text-[11px] text-stone-400 font-normal">Available placeholder: {'{brand}'}. Used by header, footer and contact buttons.</span>
            </label>
            <label className="block font-semibold text-stone-700 sm:col-span-2">
              Product WhatsApp message template
              <textarea rows={3} name="productWhatsAppTemplate" value={formData.productWhatsAppTemplate} onChange={handleInputChange} className="mt-1 w-full px-3 py-2 border border-stone-300 rounded outline-none focus:border-brand font-normal" />
              <span className="text-[11px] text-stone-400 font-normal">Placeholders: {'{brand}'}, {'{product}'}, {'{variant}'}, {'{quantity}'}, {'{price}'}, {'{link}'}.</span>
            </label>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Fulfillment Hub / Store Address
              </label>
              <input
                type="text"
                name="address"
                value={formData.address}
                onChange={handleInputChange}
                placeholder="12 Victoria Island, Lagos, Nigeria"
                className="w-full px-3 py-2 border border-stone-300 rounded outline-none focus:border-brand"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-stone-700 mb-1">
                Operating Hours
              </label>
              <input
                type="text"
                name="businessHours"
                value={formData.businessHours}
                onChange={handleInputChange}
                placeholder="Monday – Saturday: 9:00 AM – 6:00 PM WAT"
                className="w-full px-3 py-2 border border-stone-300 rounded outline-none focus:border-brand"
              />
            </div>
          </div>
        </div>

        {/* 2. Delivery & Fulfillment Rules */}
        <div className="bg-white p-6 rounded-lg border border-stone-200 shadow-clean space-y-4">
          <h2 className="text-sm font-bold text-stone-900 uppercase tracking-wider pb-2 border-b border-stone-100 flex items-center gap-2">
            <Truck className="w-4 h-4 text-brand" />
            2. Delivery & Fulfillment Rules
          </h2>

          <div className="space-y-4">
            {/* Free Shipping Toggle */}
            <div className="p-4 bg-stone-50 rounded-lg border border-stone-200/80 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <strong className="text-stone-900 block font-semibold">
                    Free Delivery Threshold
                  </strong>
                  <p className="text-stone-500 text-[11px]">
                    Automatically waive shipping fees when cart total reaches or exceeds this amount.
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    name="enableFreeDelivery"
                    checked={formData.enableFreeDelivery}
                    onChange={handleInputChange}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-stone-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                </label>
              </div>

              {formData.enableFreeDelivery && (
                <div className="pt-2 border-t border-stone-200/60 flex items-center gap-2">
                  <span className="font-semibold text-stone-700">Minimum Order (₦):</span>
                  <input
                    type="number"
                    name="freeDeliveryThreshold"
                    value={formData.freeDeliveryThreshold}
                    onChange={handleInputChange}
                    className="w-36 px-3 py-1.5 border border-stone-300 rounded outline-none bg-white font-mono font-bold"
                  />
                  <span className="text-stone-500 text-[11px]">
                    Current: {formatNaira(formData.freeDeliveryThreshold)}
                  </span>
                </div>
              )}
            </div>

            {/* In-store Pickup Toggle */}
            <div className="p-4 bg-stone-50 rounded-lg border border-stone-200/80 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <strong className="text-stone-900 block font-semibold">
                    Customer Self-Pickup Option
                  </strong>
                  <p className="text-stone-500 text-[11px]">
                    Allow customers at checkout to select free self-pickup at your Lagos fulfillment hub.
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    name="enablePickup"
                    checked={formData.enablePickup}
                    onChange={handleInputChange}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-stone-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                </label>
              </div>

              {formData.enablePickup && (
                <div className="pt-2 border-t border-stone-200/60 space-y-2">
                  <label className="block font-semibold text-stone-700">
                    Pickup Hub Address & Instructions:
                  </label>
                  <input
                    type="text"
                    name="pickupAddress"
                    value={formData.pickupAddress}
                    onChange={handleInputChange}
                    placeholder="e.g. MD Store Hub, Suite 4B, Victoria Island, Lagos"
                    className="w-full px-3 py-2 border border-stone-300 rounded outline-none bg-white text-xs"
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 3. Bank Transfer Payment Details */}
        <div className="bg-white p-6 rounded-lg border border-stone-200 shadow-clean space-y-4">
          <h2 className="text-sm font-bold text-stone-900 uppercase tracking-wider pb-2 border-b border-stone-100 flex items-center gap-2">
            <Building className="w-4 h-4 text-brand" />
            3. Bank Transfer Payment Instructions
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Bank Name *
              </label>
              <input
                type="text"
                name="bankName"
                value={formData.bankName}
                onChange={handleInputChange}
                placeholder="Guaranty Trust Bank (GTBank)"
                className="w-full px-3 py-2 border border-stone-300 rounded outline-none focus:border-brand"
              />
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Account Number *
              </label>
              <input
                type="text"
                name="accountNumber"
                value={formData.accountNumber}
                onChange={handleInputChange}
                placeholder="0123456789"
                className="w-full px-3 py-2 border border-stone-300 rounded outline-none focus:border-brand font-mono font-bold"
              />
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Account Name *
              </label>
              <input
                type="text"
                name="accountName"
                value={formData.accountName}
                onChange={handleInputChange}
                placeholder="MD Store Nigeria Ltd"
                className="w-full px-3 py-2 border border-stone-300 rounded outline-none focus:border-brand"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block font-semibold text-stone-700 mb-1">
                Payment Guidance Note (Displayed on Order Confirmation & Email)
              </label>
              <textarea
                rows={2}
                name="paymentNote"
                value={formData.paymentNote}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-stone-300 rounded outline-none focus:border-brand"
              />
            </div>
          </div>
        </div>

        {/* 4. Social Media Links */}
        <div className="bg-white p-6 rounded-lg border border-stone-200 shadow-clean space-y-4">
          <h2 className="text-sm font-bold text-stone-900 uppercase tracking-wider pb-2 border-b border-stone-100 flex items-center gap-2">
            <Share2 className="w-4 h-4 text-brand" />
            4. Social Media Presence
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Instagram Profile URL
              </label>
              <input
                type="url"
                name="instagram"
                value={formData.instagram}
                onChange={handleInputChange}
                placeholder="https://instagram.com/mdstore_ng"
                className="w-full px-3 py-2 border border-stone-300 rounded outline-none focus:border-brand"
              />
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                Twitter / X Profile URL
              </label>
              <input
                type="url"
                name="twitter"
                value={formData.twitter}
                onChange={handleInputChange}
                placeholder="https://twitter.com/mdstore_ng"
                className="w-full px-3 py-2 border border-stone-300 rounded outline-none focus:border-brand"
              />
            </div>

            <div>
              <label className="block font-semibold text-stone-700 mb-1">
                TikTok Profile URL
              </label>
              <input
                type="url"
                name="tiktok"
                value={formData.tiktok}
                onChange={handleInputChange}
                placeholder="https://tiktok.com/@mdstore_ng"
                className="w-full px-3 py-2 border border-stone-300 rounded outline-none focus:border-brand"
              />
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-end pt-4">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 bg-brand hover:bg-brand-hover text-white rounded-md font-semibold text-sm flex items-center gap-2 transition shadow-md disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Saving Changes...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" /> Save All Site Settings
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
