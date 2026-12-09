"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Save,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ChevronDown,
  ExternalLink,
} from "lucide-react";
import { DEFAULT_SITE_SETTINGS, type SiteSettingsData } from "@/lib/settings";
import { DEFAULT_BRAND, DEFAULT_SECTIONS, type CMSSection } from "@/lib/cms";
import { MediaUploadField } from "@/components/admin/MediaUploadField";
import CMSManager from "@/components/admin/CMSManager";

type Tab = "store" | "homepage" | "pages";

export default function AdminSettingsPage() {
  const [tab, setTab] = useState<Tab>("store");
  const [formData, setFormData] = useState<SiteSettingsData>(DEFAULT_SITE_SETTINGS);
  const [brandLogo, setBrandLogo] = useState("");
  const [brandDoc, setBrandDoc] = useState<typeof DEFAULT_BRAND>(DEFAULT_BRAND);
  const [sections, setSections] = useState<CMSSection[]>(DEFAULT_SECTIONS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    void loadAll();
  }, []);

  async function loadAll() {
    try {
      setLoading(true);
      const [settingsRes, cmsRes] = await Promise.all([
        fetch("/api/admin/settings", { cache: "no-store" }),
        fetch("/api/admin/cms", { cache: "no-store" }),
      ]);
      const [settingsData, cmsData] = await Promise.all([settingsRes.json(), cmsRes.json()]);
      if (settingsData.settings) {
        setFormData(settingsData.settings);
      }
      if (cmsData.brand) {
        setBrandDoc({ ...DEFAULT_BRAND, ...cmsData.brand });
        setBrandLogo(cmsData.brand.logo || "");
        if (cmsData.brand.name && settingsData.settings) {
          setFormData((prev) => ({ ...prev, brandName: cmsData.brand.name }));
        }
      }
      if (Array.isArray(cmsData.homepage)) {
        setSections(cmsData.homepage);
      }
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : "Could not load store settings.");
    } finally {
      setLoading(false);
    }
  }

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

  async function saveStoreSettings(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSuccessMessage(null);
    setErrorMessage(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.supportEmail.trim())) {
      setErrorMessage("Enter a valid support email address.");
      setSaving(false);
      return;
    }

    if (formData.supportPhone.replace(/\D/g, "").length < 10) {
      setErrorMessage("Enter a valid Nigerian phone number.");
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
      if (!res.ok) throw new Error(data.error || "Could not save store settings.");

      // Also save brand logo & brand name in CMS so Header, Footer, and Logo stay in sync
      const updatedBrand = {
        ...brandDoc,
        name: formData.brandName.trim() || brandDoc.name,
        logo: brandLogo,
      };
      const brandRes = await fetch("/api/admin/cms", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: "brand", value: updatedBrand }),
      });
      if (brandRes.ok) {
        const brandPayload = await brandRes.json();
        setBrandDoc(brandPayload.value);
      }

      if (data.settings) setFormData(data.settings);
      setSuccessMessage("Saved! Store details and bank settings are now live on the main site.");
      setTimeout(() => setSuccessMessage(null), 5000);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Could not save store settings.");
    } finally {
      setSaving(false);
    }
  }

  async function saveHomepage(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSuccessMessage(null);
    setErrorMessage(null);

    try {
      const res = await fetch("/api/admin/cms", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: "homepage", value: sections }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save homepage.");
      setSections(data.value);
      setSuccessMessage("Homepage saved! Refresh the main site to see your updates.");
      setTimeout(() => setSuccessMessage(null), 5000);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Could not save homepage.");
    } finally {
      setSaving(false);
    }
  }

  const heroSection = sections.find((s) => s.type === "Hero") || sections[0];
  const updateHero = (patch: Partial<CMSSection>) => {
    if (!heroSection) return;
    setSections((prev) =>
      prev.map((s) => (s.id === heroSection.id ? { ...s, ...patch } : s))
    );
  };

  if (loading) {
    return (
      <div className="p-16 text-center text-stone-500 text-xs flex items-center justify-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-brand" />
        Loading store settings...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 tracking-tight">Store Settings</h1>
          <p className="text-xs text-stone-500 mt-1">
            Update your brand info, WhatsApp & bank details, homepage hero, and store pages.
          </p>
        </div>
        <Link
          href="/"
          target="_blank"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
        >
          View live site <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Clean 3-Tab Switcher */}
      <div className="inline-flex flex-wrap gap-1 p-1 bg-white border border-stone-200 rounded-xl shadow-clean">
        {[
          { key: "store" as const, label: "Brand, Contact & Bank" },
          { key: "homepage" as const, label: "Hero Video / GIF & Banner" },
          { key: "pages" as const, label: "Pages" },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => {
              setTab(item.key);
              setErrorMessage(null);
              setSuccessMessage(null);
            }}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition ${
              tab === item.key
                ? "bg-[#6B4226] text-white shadow-sm"
                : "text-stone-600 hover:text-stone-900 hover:bg-stone-100"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Persistent Feedback Alerts */}
      {successMessage && (
        <div
          role="status"
          className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-center gap-2 font-medium"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}
      {errorMessage && (
        <div
          role="alert"
          className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2 font-medium"
        >
          <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* TAB 1: Essential Store, Contact & Bank Settings */}
      {tab === "store" && (
        <form onSubmit={saveStoreSettings} className="space-y-6 text-xs">
          {/* Core Identity & Contact */}
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-clean space-y-4">
            <h2 className="text-sm font-bold text-stone-900 pb-2 border-b border-stone-100">
              Brand & Contact Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="font-semibold text-stone-700">Brand Name</span>
                <input
                  type="text"
                  name="brandName"
                  value={formData.brandName}
                  onChange={handleInputChange}
                  required
                  className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-stone-300 outline-none focus:border-brand"
                />
              </label>

              <label className="block">
                <span className="font-semibold text-stone-700">WhatsApp Number</span>
                <input
                  type="text"
                  name="whatsappNumber"
                  value={formData.whatsappNumber}
                  onChange={handleInputChange}
                  placeholder="2349138667359"
                  required
                  className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-stone-300 outline-none focus:border-brand"
                />
              </label>

              <label className="block">
                <span className="font-semibold text-stone-700">Support Phone</span>
                <input
                  type="text"
                  name="supportPhone"
                  value={formData.supportPhone}
                  onChange={handleInputChange}
                  required
                  className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-stone-300 outline-none focus:border-brand"
                />
              </label>

              <label className="block">
                <span className="font-semibold text-stone-700">Support Email</span>
                <input
                  type="email"
                  name="supportEmail"
                  value={formData.supportEmail}
                  onChange={handleInputChange}
                  required
                  className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-stone-300 outline-none focus:border-brand"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="font-semibold text-stone-700">Store Location / Address</span>
                <input
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-stone-300 outline-none focus:border-brand"
                />
              </label>

              <div className="sm:col-span-2 pt-1">
                <span className="font-semibold text-stone-700 block mb-1.5">Brand Logo</span>
                <div className="flex flex-wrap items-center gap-4">
                  {brandLogo && (
                    <img
                      src={brandLogo}
                      alt="Brand logo preview"
                      className="h-12 max-w-36 object-contain rounded border border-stone-200 p-1 bg-stone-50"
                    />
                  )}
                  <MediaUploadField
                    label={brandLogo ? "Change Logo" : "Upload Logo"}
                    onUploaded={(media) => setBrandLogo(media.url)}
                  />
                  {brandLogo && (
                    <button
                      type="button"
                      onClick={() => setBrandLogo("")}
                      className="text-xs text-red-700 hover:underline"
                    >
                      Remove logo
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Bank Transfer Details */}
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-clean space-y-4">
            <h2 className="text-sm font-bold text-stone-900 pb-2 border-b border-stone-100">
              Bank Transfer Details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="block">
                <span className="font-semibold text-stone-700">Bank Name</span>
                <input
                  type="text"
                  name="bankName"
                  value={formData.bankName}
                  onChange={handleInputChange}
                  className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-stone-300 outline-none focus:border-brand"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-stone-700">Account Number</span>
                <input
                  type="text"
                  name="accountNumber"
                  value={formData.accountNumber}
                  onChange={handleInputChange}
                  className="mt-1 w-full px-3 py-2 text-sm font-mono rounded-lg border border-stone-300 outline-none focus:border-brand"
                />
              </label>
              <label className="block">
                <span className="font-semibold text-stone-700">Account Name</span>
                <input
                  type="text"
                  name="accountName"
                  value={formData.accountName}
                  onChange={handleInputChange}
                  className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-stone-300 outline-none focus:border-brand"
                />
              </label>
              <label className="block sm:col-span-3">
                <span className="font-semibold text-stone-700">Payment Note</span>
                <input
                  type="text"
                  name="paymentNote"
                  value={formData.paymentNote}
                  onChange={handleInputChange}
                  className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-stone-300 outline-none focus:border-brand"
                />
              </label>
            </div>
          </div>

          {/* Collapsible Advanced Options (keeps main form clean & uncluttered) */}
          <details className="bg-white rounded-2xl border border-stone-200 shadow-clean overflow-hidden">
            <summary className="px-6 py-4 cursor-pointer text-xs font-bold text-stone-700 flex items-center justify-between hover:bg-stone-50">
              <span>More Options (Free Delivery, Pickup, Business Hours, Socials & WhatsApp Templates)</span>
              <ChevronDown className="w-4 h-4 text-stone-400" />
            </summary>
            <div className="p-6 pt-2 border-t border-stone-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block sm:col-span-2">
                <span className="font-semibold text-stone-700">Tagline</span>
                <input
                  type="text"
                  name="tagline"
                  value={formData.tagline}
                  onChange={handleInputChange}
                  className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-stone-300 outline-none focus:border-brand"
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="font-semibold text-stone-700">Business Hours</span>
                <input
                  type="text"
                  name="businessHours"
                  value={formData.businessHours}
                  onChange={handleInputChange}
                  className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-stone-300 outline-none focus:border-brand"
                />
              </label>

              <label className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  name="enableFreeDelivery"
                  checked={formData.enableFreeDelivery}
                  onChange={handleInputChange}
                />
                <span className="font-semibold text-stone-700">Enable Free Delivery Above Threshold</span>
              </label>
              <label className="block">
                <span className="font-semibold text-stone-700">Free Delivery Threshold (₦)</span>
                <input
                  type="number"
                  name="freeDeliveryThreshold"
                  min={0}
                  value={formData.freeDeliveryThreshold}
                  onChange={handleInputChange}
                  className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-stone-300 outline-none focus:border-brand"
                />
              </label>

              <label className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  name="enablePickup"
                  checked={formData.enablePickup}
                  onChange={handleInputChange}
                />
                <span className="font-semibold text-stone-700">Enable Hub Self-Pickup</span>
              </label>
              <label className="block">
                <span className="font-semibold text-stone-700">Pickup Address</span>
                <input
                  type="text"
                  name="pickupAddress"
                  value={formData.pickupAddress}
                  onChange={handleInputChange}
                  className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-stone-300 outline-none focus:border-brand"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="font-semibold text-stone-700">General WhatsApp Greeting</span>
                <input
                  type="text"
                  name="generalWhatsAppMessage"
                  value={formData.generalWhatsAppMessage}
                  onChange={handleInputChange}
                  className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-stone-300 outline-none focus:border-brand"
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="font-semibold text-stone-700">Product WhatsApp Message Template</span>
                <input
                  type="text"
                  name="productWhatsAppTemplate"
                  value={formData.productWhatsAppTemplate}
                  onChange={handleInputChange}
                  className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-stone-300 outline-none focus:border-brand"
                />
              </label>
            </div>
          </details>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#6B4226] hover:bg-[#4A2C17] text-white text-xs font-bold rounded-xl shadow-sm transition disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? "Saving..." : "Save Store Settings"}
          </button>
        </form>
      )}

      {/* TAB 2: Simple Homepage Hero & Section Visibility */}
      {tab === "homepage" && heroSection && (
        <form onSubmit={saveHomepage} className="space-y-6 text-xs">
          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-clean space-y-4">
            <h2 className="text-sm font-bold text-stone-900 pb-2 border-b border-stone-100">
              Homepage Hero Banner
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block sm:col-span-2">
                <span className="font-semibold text-stone-700">Headline</span>
                <input
                  type="text"
                  value={heroSection.headline}
                  onChange={(e) => updateHero({ headline: e.target.value })}
                  className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-stone-300 outline-none focus:border-brand"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="font-semibold text-stone-700">Subtext</span>
                <textarea
                  rows={2}
                  value={heroSection.subtext}
                  onChange={(e) => updateHero({ subtext: e.target.value })}
                  className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-stone-300 outline-none focus:border-brand"
                />
              </label>

              <label className="block">
                <span className="font-semibold text-stone-700">Button Text</span>
                <input
                  type="text"
                  value={heroSection.buttonText}
                  onChange={(e) => updateHero({ buttonText: e.target.value })}
                  className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-stone-300 outline-none focus:border-brand"
                />
              </label>

              <label className="block">
                <span className="font-semibold text-stone-700">Button Link</span>
                <input
                  type="text"
                  value={heroSection.buttonLink}
                  onChange={(e) => updateHero({ buttonLink: e.target.value })}
                  className="mt-1 w-full px-3 py-2 text-sm rounded-lg border border-stone-300 outline-none focus:border-brand"
                />
              </label>

              {/* Dedicated Hero Video / GIF Showcase Editor */}
              <div className="sm:col-span-2 rounded-xl border border-stone-200 bg-stone-50/70 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-stone-900 block">
                      Hero Video / GIF Banner
                    </span>
                    <span className="text-[11px] text-stone-500">
                      Upload an MP4, WebM, MOV video or animated GIF shown directly under the navbar.
                    </span>
                  </div>
                  {(heroSection.videoUrl || heroSection.image) && (
                    <button
                      type="button"
                      onClick={() => updateHero({ image: "", videoUrl: "" })}
                      className="text-xs font-semibold text-red-700 hover:underline"
                    >
                      Remove media
                    </button>
                  )}
                </div>

                {/* Live Rectangular Preview */}
                {heroSection.videoUrl ? (
                  <div className="relative aspect-[16/9] max-h-52 w-full max-w-md rounded-xl overflow-hidden bg-[#1D110A] border border-stone-300 shadow-sm">
                    <video
                      key={heroSection.videoUrl}
                      src={heroSection.videoUrl}
                      poster={heroSection.image || undefined}
                      muted
                      loop
                      playsInline
                      autoPlay
                      className="h-full w-full object-cover object-center"
                    />
                  </div>
                ) : heroSection.image ? (
                  <div className="relative aspect-[16/9] max-h-52 w-full max-w-md rounded-xl overflow-hidden bg-[#1D110A] border border-stone-300 shadow-sm">
                    <img
                      src={heroSection.image}
                      alt="Hero banner preview"
                      className="h-full w-full object-cover object-center"
                    />
                  </div>
                ) : (
                  <div className="aspect-[16/9] max-h-40 w-full max-w-md rounded-xl border border-dashed border-stone-300 bg-white flex items-center justify-center text-xs text-stone-400">
                    No video or GIF selected
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3">
                  <MediaUploadField
                    label={heroSection.videoUrl || heroSection.image ? "Replace Video / GIF" : "Upload Video / GIF"}
                    onUploaded={(media) => {
                      if (media.mediaType === "video" || media.videoUrl) {
                        updateHero({
                          videoUrl: media.videoUrl || media.url,
                          image: media.posterUrl || "",
                        });
                      } else {
                        updateHero({
                          videoUrl: "",
                          image: media.url,
                        });
                      }
                    }}
                  />
                  {heroSection.videoUrl !== "/media/uploads/hero-showcase.mp4" && (
                    <button
                      type="button"
                      onClick={() =>
                        updateHero({
                          videoUrl: "/media/uploads/hero-showcase.mp4",
                          image: "",
                        })
                      }
                      className="text-xs font-semibold text-brand hover:underline"
                    >
                      Restore default video
                    </button>
                  )}
                </div>

                <label className="block pt-1">
                  <span className="font-semibold text-stone-600 text-[11px]">
                    Or paste Video / GIF URL directly
                  </span>
                  <input
                    type="text"
                    placeholder="/media/uploads/hero-showcase.mp4"
                    value={heroSection.videoUrl || heroSection.image || ""}
                    onChange={(e) => {
                      const val = e.target.value.trim();
                      if (/\.(mp4|webm|mov|m4v)(\?|$)/i.test(val)) {
                        updateHero({ videoUrl: val });
                      } else {
                        updateHero({ videoUrl: "", image: val });
                      }
                    }}
                    className="mt-1 w-full px-3 py-1.5 text-xs font-mono rounded-lg border border-stone-300 bg-white outline-none focus:border-brand"
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-stone-200 shadow-clean space-y-3">
            <h2 className="text-sm font-bold text-stone-900 pb-2 border-b border-stone-100">
              Show / Hide Homepage Sections
            </h2>
            <div className="divide-y divide-stone-100">
              {sections.map((section) => (
                <label
                  key={section.id}
                  className="py-2.5 flex items-center justify-between gap-3 cursor-pointer"
                >
                  <span className="font-semibold text-stone-800">
                    {section.headline || section.title || section.type}
                    <span className="ml-2 text-stone-400 font-normal">({section.type})</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={section.visible}
                    onChange={(e) =>
                      setSections((prev) =>
                        prev.map((item) =>
                          item.id === section.id ? { ...item, visible: e.target.checked } : item
                        )
                      )
                    }
                  />
                </label>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#6B4226] hover:bg-[#4A2C17] text-white text-xs font-bold rounded-xl shadow-sm transition disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? "Saving..." : "Save Homepage"}
          </button>
        </form>
      )}

      {/* TAB 3: Pages Editor */}
      {tab === "pages" && <CMSManager area="pages" />}
    </div>
  );
}
