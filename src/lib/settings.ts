import prisma from "@/lib/prisma";
import { BRAND_CONFIG } from "@/config/brand";
import { unstable_cache } from "next/cache";

export interface SiteSettingsData {
  id: string;
  brandName: string;
  tagline: string;
  supportPhone: string;
  whatsappNumber: string;
  generalWhatsAppMessage: string;
  productWhatsAppTemplate: string;
  supportEmail: string;
  address: string;
  businessHours: string;
  instagram: string;
  twitter: string;
  tiktok: string;
  freeDeliveryThreshold: number;
  enableFreeDelivery: boolean;
  enablePickup: boolean;
  pickupAddress: string;
  pickupFee: number;
  bankName: string;
  accountNumber: string;
  accountName: string;
  paymentNote: string;
  updatedAt?: Date | string;
}

/**
 * Converts any entered Nigerian phone number format into strict digits-only format for wa.me links
 * e.g., "+234 913 866 7359" -> "2349138667359"
 * e.g., "09138667359" -> "2349138667359"
 * e.g., "2349138667359" -> "2349138667359"
 */
export function cleanWhatsAppNumber(input?: string | null): string {
  if (!input) return "2349138667359";
  const digits = input.replace(/\D/g, "");
  if (digits.startsWith("234") && digits.length >= 13) {
    return digits;
  }
  if (digits.startsWith("0") && digits.length === 11) {
    return "234" + digits.slice(1);
  }
  if (digits.length === 10) {
    return "234" + digits;
  }
  if (digits.startsWith("234")) {
    return digits;
  }
  return digits || "2349138667359";
}

/**
 * Normalizes display phone format (e.g. +234 913 866 7359)
 */
export function formatPhoneDisplay(input?: string | null): string {
  if (!input) return "+234 913 866 7359";
  const cleaned = cleanWhatsAppNumber(input);
  if (cleaned.startsWith("234") && cleaned.length === 13) {
    return `+234 ${cleaned.slice(3, 6)} ${cleaned.slice(6, 9)} ${cleaned.slice(9)}`;
  }
  return input;
}

export const DEFAULT_SITE_SETTINGS: SiteSettingsData = {
  id: "default",
  brandName: BRAND_CONFIG.name,
  tagline: BRAND_CONFIG.tagline,
  supportPhone: "+234 913 866 7359",
  whatsappNumber: "2349138667359",
  generalWhatsAppMessage: "Hello {brand}, I would like to place an order. Please help me.",
  productWhatsAppTemplate: "Hello {brand}, I would like to order: {product}, {variant}, quantity {quantity}, price ₦{price}. Link: {link}",
  supportEmail: "mayorsdeck83@gmail.com",
  address: "Lagos, Nigeria",
  businessHours: "Monday – Saturday: 9:00 AM – 6:00 PM WAT",
  instagram: BRAND_CONFIG.socials.instagram,
  twitter: BRAND_CONFIG.socials.twitter,
  tiktok: BRAND_CONFIG.socials.tiktok,
  freeDeliveryThreshold: 100000,
  enableFreeDelivery: false,
  enablePickup: false,
  pickupAddress: "MD Store Hub, 12 Victoria Island, Lagos, Nigeria",
  pickupFee: 0,
  bankName: BRAND_CONFIG.paymentInstructions.bankName,
  accountNumber: BRAND_CONFIG.paymentInstructions.accountNumber,
  accountName: BRAND_CONFIG.paymentInstructions.accountName,
  paymentNote: BRAND_CONFIG.paymentInstructions.note,
};

// In-memory runtime cache for environments where DB is temporarily inaccessible
let memorySettingsCache: SiteSettingsData | null = null;

async function fetchSettingsFromDatabase(): Promise<SiteSettingsData> {
  try {
    const row = await prisma.siteSettings.findUnique({
      where: { id: "default" },
    });

    if (!row) {
      // Check if we can seed it now
      try {
        const created = await prisma.siteSettings.create({
          data: {
            id: "default",
            brandName: DEFAULT_SITE_SETTINGS.brandName,
            tagline: DEFAULT_SITE_SETTINGS.tagline,
            supportPhone: DEFAULT_SITE_SETTINGS.supportPhone,
            whatsappNumber: DEFAULT_SITE_SETTINGS.whatsappNumber,
            generalWhatsAppMessage: DEFAULT_SITE_SETTINGS.generalWhatsAppMessage,
            productWhatsAppTemplate: DEFAULT_SITE_SETTINGS.productWhatsAppTemplate,
            supportEmail: DEFAULT_SITE_SETTINGS.supportEmail,
            address: DEFAULT_SITE_SETTINGS.address,
            businessHours: DEFAULT_SITE_SETTINGS.businessHours,
            instagram: DEFAULT_SITE_SETTINGS.instagram,
            twitter: DEFAULT_SITE_SETTINGS.twitter,
            tiktok: DEFAULT_SITE_SETTINGS.tiktok,
            freeDeliveryThreshold: DEFAULT_SITE_SETTINGS.freeDeliveryThreshold,
            enableFreeDelivery: DEFAULT_SITE_SETTINGS.enableFreeDelivery,
            enablePickup: DEFAULT_SITE_SETTINGS.enablePickup,
            pickupAddress: DEFAULT_SITE_SETTINGS.pickupAddress,
            pickupFee: DEFAULT_SITE_SETTINGS.pickupFee,
            bankName: DEFAULT_SITE_SETTINGS.bankName,
            accountNumber: DEFAULT_SITE_SETTINGS.accountNumber,
            accountName: DEFAULT_SITE_SETTINGS.accountName,
            paymentNote: DEFAULT_SITE_SETTINGS.paymentNote,
          },
        });
        const mappedCreated: SiteSettingsData = {
          ...created,
          freeDeliveryThreshold: created.freeDeliveryThreshold ?? 100000,
          pickupAddress: created.pickupAddress ?? DEFAULT_SITE_SETTINGS.pickupAddress,
          bankName: created.bankName ?? DEFAULT_SITE_SETTINGS.bankName,
          accountNumber: created.accountNumber ?? DEFAULT_SITE_SETTINGS.accountNumber,
          accountName: created.accountName ?? DEFAULT_SITE_SETTINGS.accountName,
          paymentNote: created.paymentNote ?? DEFAULT_SITE_SETTINGS.paymentNote,
        };
        memorySettingsCache = mappedCreated;
        return mappedCreated;
      } catch {
        if (process.env.NODE_ENV === "production") {
          throw new Error("Production database unavailable. Could not initialize site settings from PostgreSQL.");
        }
        return DEFAULT_SITE_SETTINGS;
      }
    }

    const mapped: SiteSettingsData = {
      id: row.id,
      brandName: row.brandName || DEFAULT_SITE_SETTINGS.brandName,
      tagline: row.tagline || DEFAULT_SITE_SETTINGS.tagline,
      supportPhone: row.supportPhone || DEFAULT_SITE_SETTINGS.supportPhone,
      whatsappNumber: cleanWhatsAppNumber(row.whatsappNumber),
      generalWhatsAppMessage: row.generalWhatsAppMessage || DEFAULT_SITE_SETTINGS.generalWhatsAppMessage,
      productWhatsAppTemplate: row.productWhatsAppTemplate || DEFAULT_SITE_SETTINGS.productWhatsAppTemplate,
      supportEmail: row.supportEmail || DEFAULT_SITE_SETTINGS.supportEmail,
      address: row.address || DEFAULT_SITE_SETTINGS.address,
      businessHours: row.businessHours || DEFAULT_SITE_SETTINGS.businessHours,
      instagram: row.instagram || DEFAULT_SITE_SETTINGS.instagram,
      twitter: row.twitter || DEFAULT_SITE_SETTINGS.twitter,
      tiktok: row.tiktok || DEFAULT_SITE_SETTINGS.tiktok,
      freeDeliveryThreshold: row.freeDeliveryThreshold ?? DEFAULT_SITE_SETTINGS.freeDeliveryThreshold,
      enableFreeDelivery: row.enableFreeDelivery ?? false,
      enablePickup: row.enablePickup ?? false,
      pickupAddress: row.pickupAddress || DEFAULT_SITE_SETTINGS.pickupAddress,
      pickupFee: row.pickupFee ?? 0,
      bankName: row.bankName || DEFAULT_SITE_SETTINGS.bankName,
      accountNumber: row.accountNumber || DEFAULT_SITE_SETTINGS.accountNumber,
      accountName: row.accountName || DEFAULT_SITE_SETTINGS.accountName,
      paymentNote: row.paymentNote || DEFAULT_SITE_SETTINGS.paymentNote,
      updatedAt: row.updatedAt,
    };

    memorySettingsCache = mapped;
    return mapped;
  } catch (err) {
    console.warn("getSiteSettings DB fallback:", err instanceof Error ? err.message : err);
    if (process.env.NODE_ENV === "production") {
      throw new Error("Production database unavailable. Check the PostgreSQL service and DATABASE_URL.");
    }
    return memorySettingsCache || DEFAULT_SITE_SETTINGS;
  }
}

/**
 * Server-side cached helper to retrieve active site settings
 */
export const getSiteSettings = unstable_cache(
  async (): Promise<SiteSettingsData> => {
    return fetchSettingsFromDatabase();
  },
  ["site-settings-key"],
  { tags: ["site-settings"], revalidate: 60 }
);

/**
 * In-memory fallback updater if DB is not connected
 */
export function setRuntimeSettings(data: Partial<SiteSettingsData>): SiteSettingsData {
  const current = memorySettingsCache || DEFAULT_SITE_SETTINGS;
  memorySettingsCache = {
    ...current,
    ...data,
    whatsappNumber: cleanWhatsAppNumber(data.whatsappNumber || current.whatsappNumber),
  };
  return memorySettingsCache;
}
