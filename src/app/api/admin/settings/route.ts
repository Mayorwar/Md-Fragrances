import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import prisma from "@/lib/prisma";
import {
  getSiteSettings,
  cleanWhatsAppNumber,
  setRuntimeSettings,
  type SiteSettingsData,
} from "@/lib/settings";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";

export const dynamic = "force-dynamic";

const optStr = (max: number) => z.string().max(max).nullable().optional();
const settingsInput = z.object({
  id: z.string().optional(),
  createdAt: z.union([z.string(), z.date()]).optional(),
  updatedAt: z.union([z.string(), z.date()]).optional(),
  brandName: z.string().trim().min(1).max(100).optional(),
  tagline: optStr(300),
  supportPhone: optStr(40),
  whatsappNumber: optStr(40),
  generalWhatsAppMessage: optStr(1000),
  productWhatsAppTemplate: optStr(2000),
  supportEmail: optStr(254),
  address: optStr(500),
  businessHours: optStr(300),
  instagram: optStr(500),
  twitter: optStr(500),
  tiktok: optStr(500),
  freeDeliveryThreshold: z.coerce.number().finite().nonnegative().optional(),
  enableFreeDelivery: z.boolean().optional(),
  enablePickup: z.boolean().optional(),
  pickupAddress: optStr(500),
  pickupFee: z.coerce.number().finite().nonnegative().optional(),
  bankName: optStr(160),
  accountNumber: optStr(80),
  accountName: optStr(160),
  paymentNote: optStr(1000),
});

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
  }

  try {
    const settings = await getSiteSettings();
    return NextResponse.json({ success: true, settings });
  } catch (error) {
    console.error("Failed to fetch settings:", error);
    return NextResponse.json(
      { error: process.env.NODE_ENV === "production" ? "Production database unavailable. Check PostgreSQL and DATABASE_URL." : "Failed to fetch settings" },
      { status: process.env.NODE_ENV === "production" ? 503 : 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
  }

  try {
    const body = await req.json();

    if (body && typeof body === "object" && "key" in body) {
      const legacy = z.object({ key: z.string().trim().min(1).max(120), value: z.string().max(100_000) }).safeParse(body);
      if (!legacy.success) return NextResponse.json({ error: legacy.error.issues[0]?.message || "Invalid setting." }, { status: 400 });
      const setting = await prisma.siteSetting.upsert({
        where: { key: legacy.data.key },
        update: { value: legacy.data.value },
        create: { key: legacy.data.key, value: legacy.data.value },
      });
      revalidatePath("/", "layout");
      return NextResponse.json({ success: true, setting });
    }

    const parsed = settingsInput.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid settings." }, { status: 400 });

    // Otherwise it's a SiteSettings object update
    const {
      brandName,
      tagline,
      supportPhone,
      whatsappNumber,
      generalWhatsAppMessage,
      productWhatsAppTemplate,
      supportEmail,
      address,
      businessHours,
      instagram,
      twitter,
      tiktok,
      freeDeliveryThreshold,
      enableFreeDelivery,
      enablePickup,
      pickupAddress,
      pickupFee,
      bankName,
      accountNumber,
      accountName,
      paymentNote,
    } = parsed.data;

    // 1. Validation: Email
    if (supportEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail.trim())) {
      return NextResponse.json(
        { error: "Please provide a valid support email address" },
        { status: 400 }
      );
    }

    // 2. Validation: Phone
    const digitsOnly = (supportPhone || "").replace(/\D/g, "");
    if (supportPhone && digitsOnly.length < 10) {
      return NextResponse.json(
        { error: "Support phone must be a valid Nigerian phone number" },
        { status: 400 }
      );
    }

    // 3. Format WhatsApp link
    const cleanedWa = cleanWhatsAppNumber(whatsappNumber || supportPhone);

    const updatePayload = {
      ...(brandName ? { brandName: brandName.trim() } : {}),
      ...(tagline ? { tagline: tagline.trim() } : {}),
      ...(supportPhone ? { supportPhone: supportPhone.trim() } : {}),
      whatsappNumber: cleanedWa,
      generalWhatsAppMessage: generalWhatsAppMessage?.trim() || "Hello {brand}, I would like to place an order. Please help me.",
      productWhatsAppTemplate: productWhatsAppTemplate?.trim() || "Hello {brand}, I would like to order: {product}, {variant}, quantity {quantity}, price ₦{price}. Link: {link}",
      ...(supportEmail ? { supportEmail: supportEmail.trim().toLowerCase() } : {}),
      ...(address ? { address: address.trim() } : {}),
      ...(businessHours ? { businessHours: businessHours.trim() } : {}),
      ...(instagram ? { instagram: instagram.trim() } : {}),
      ...(twitter ? { twitter: twitter.trim() } : {}),
      ...(tiktok ? { tiktok: tiktok.trim() } : {}),
      freeDeliveryThreshold:
        typeof freeDeliveryThreshold === "number" ? freeDeliveryThreshold : 100000,
      enableFreeDelivery: Boolean(enableFreeDelivery),
      enablePickup: Boolean(enablePickup),
      ...(pickupAddress ? { pickupAddress: pickupAddress.trim() } : {}),
      pickupFee: typeof pickupFee === "number" ? pickupFee : 0,
      ...(bankName ? { bankName: bankName.trim() } : {}),
      ...(accountNumber ? { accountNumber: accountNumber.trim() } : {}),
      ...(accountName ? { accountName: accountName.trim() } : {}),
      ...(paymentNote ? { paymentNote: paymentNote.trim() } : {}),
    };

    let updatedRow: SiteSettingsData;
    try {
      const saved = await prisma.siteSettings.upsert({
        where: { id: "default" },
        update: updatePayload,
        create: {
          id: "default",
          ...updatePayload,
        },
      });
      // Keep cms_brand.name synchronized when brandName is updated in Settings
      if (updatePayload.brandName) {
        const existingBrand = await prisma.siteSetting.findUnique({ where: { key: "cms_brand" } });
        if (existingBrand && existingBrand.value && typeof existingBrand.value === "object") {
          await prisma.siteSetting.update({
            where: { key: "cms_brand" },
            data: { value: { ...(existingBrand.value as Record<string, unknown>), name: updatePayload.brandName } },
          });
        }
      }
      updatedRow = {
        ...saved,
        freeDeliveryThreshold: saved.freeDeliveryThreshold ?? 100000,
        pickupAddress: saved.pickupAddress ?? "MD Store Hub, Lagos, Nigeria",
        bankName: saved.bankName ?? "Guaranty Trust Bank (GTBank)",
        accountNumber: saved.accountNumber ?? "0123456789",
        accountName: saved.accountName ?? "MD Store Nigeria Ltd",
        paymentNote: saved.paymentNote ?? "Pay by bank transfer after we confirm your order and delivery fee on WhatsApp.",
      };
    } catch (dbErr) {
      console.warn("Prisma siteSettings update fallback:", dbErr);
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json({ error: "Production database unavailable. Settings were not saved; check PostgreSQL and DATABASE_URL." }, { status: 503 });
      }
      updatedRow = setRuntimeSettings(updatePayload);
    }

    // Invalidate caches immediately
    try {
      revalidateTag("site-settings");
      revalidatePath("/", "layout");
      revalidatePath("/checkout");
      revalidatePath("/contact");
    } catch {
      // Ignore cache revalidation errors if running outside Next server context
    }

    return NextResponse.json({ success: true, settings: updatedRow });
  } catch (error) {
    console.error("SiteSettings update error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update site settings" },
      { status: 500 }
    );
  }
}
