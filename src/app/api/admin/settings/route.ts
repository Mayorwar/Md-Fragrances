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

    const messages = z.object({
      generalWhatsAppMessage: z.string().min(1).max(1000).optional(),
      productWhatsAppTemplate: z.string().min(1).max(2000).optional(),
    }).safeParse(body);
    if (!messages.success) return NextResponse.json({error:messages.error.issues[0]?.message||"Invalid WhatsApp message template"},{status:400});

    // Check if it's the legacy key-value update (for hero_banner)
    if (body.key && body.value) {
      const setting = await prisma.siteSetting.upsert({
        where: { key: body.key },
        update: { value: body.value },
        create: { key: body.key, value: body.value },
      });
      return NextResponse.json({ success: true, setting });
    }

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
    } = body;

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
      generalWhatsAppMessage: messages.data.generalWhatsAppMessage?.trim() || "Hello {brand}, I would like to place an order. Please help me.",
      productWhatsAppTemplate: messages.data.productWhatsAppTemplate?.trim() || "Hello {brand}, I would like to order: {product}, {variant}, quantity {quantity}, price ₦{price}. Link: {link}",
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
