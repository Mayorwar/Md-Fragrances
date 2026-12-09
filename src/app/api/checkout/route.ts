import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { recalculateServerCheckout } from "@/lib/data";
import { initializePaystackPayment } from "@/lib/paystack";
import { generateWhatsAppOrderUrl } from "@/lib/whatsapp";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { generateOrderNumber } from "@/lib/utils";
import { isPaystackEnabled } from "@/config/payment";
import { getSiteSettings } from "@/lib/settings";

const checkoutSchema = z.object({
  customerName: z.string().min(2, "Name must be at least 2 characters"),
  customerEmail: z
    .string()
    .email("Valid email address required")
    .optional()
    .or(z.literal(""))
    .or(z.null()),
  customerPhone: z.string().min(10, "Valid phone number required"),
  address: z.string().min(3, "Delivery address required"),
  city: z.string().min(2, "City required"),
  state: z.string().min(2, "State required"),
  orderNotes: z.string().optional(),
  paymentChannel: z.enum(["PAYSTACK", "WHATSAPP"]).default("WHATSAPP"),
  isPickup: z.boolean().optional(),
  items: z
    .array(
      z.object({
        productId: z.string(),
        variantId: z.string().nullable().optional(),
        quantity: z.number().int().positive(),
      })
    )
    .min(1, "Cart cannot be empty"),
});

export async function POST(req: NextRequest) {
  // 1. Rate limiting: 10 checkout requests per minute per IP
  const clientIp = getClientIp(req);
  const rateLimitResult = rateLimit(`checkout:${clientIp}`, {
    limit: 10,
    windowMs: 60 * 1000,
  });

  if (!rateLimitResult.success) {
    return NextResponse.json(
      { error: "Too many checkout requests. Please wait a moment and try again." },
      {
        status: 429,
        headers: {
          "Retry-After": Math.ceil((rateLimitResult.reset - Date.now()) / 1000).toString(),
        },
      }
    );
  }

  try {
    const body = await req.json();
    const parsed = checkoutSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid form input", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const {
      customerName,
      customerEmail,
      customerPhone,
      address,
      city,
      state,
      orderNotes,
      paymentChannel,
      isPickup,
      items: rawItems,
    } = parsed.data;

    // Check if Paystack is requested but disabled via feature flag
    if (paymentChannel === "PAYSTACK" && !isPaystackEnabled()) {
      return NextResponse.json(
        { error: "Online card payments are currently disabled. Please place your order via WhatsApp." },
        { status: 403 }
      );
    }

    const settings = await getSiteSettings();

    // 2. Recalculate ALL prices, variants, and delivery fees on server (NEVER trust client)
    let calculation;
    try {
      calculation = await recalculateServerCheckout(rawItems, state, isPickup);
    } catch (calcErr) {
      return NextResponse.json(
        { error: calcErr instanceof Error ? calcErr.message : "Unable to validate cart items or delivery state." },
        { status: 400 }
      );
    }

    if (calculation.items.length === 0) {
      return NextResponse.json({ error: "No valid items in cart" }, { status: 400 });
    }

    const orderNumber = generateOrderNumber();
    const reference = `MD_${Date.now()}_${Math.random().toString(36).substring(2, 6).toUpperCase()}`;

    // 3. Persist Order in database (Postgres / Prisma)
    let dbOrder = null;
    try {
      dbOrder = await prisma.order.create({
        data: {
          orderNumber,
          customerName,
          customerEmail: customerEmail?.trim() || null,
          customerPhone,
          address,
          city,
          state,
          orderNotes: orderNotes || null,
          subtotal: calculation.subtotal,
          deliveryFee: calculation.deliveryFee,
          totalAmount: calculation.totalAmount,
          paymentStatus: "PENDING",
          orderStatus: "PENDING_WHATSAPP",
          paymentReference: reference,
          channel: paymentChannel,
          stockDeducted: false,
          items: {
            create: calculation.items.map((item) => ({
              productId: item.productId,
              variantId: item.variantId || null,
              productName: item.name,
              variantLabel: item.variantLabel || null,
              unitPrice: item.unitPrice,
              quantity: item.quantity,
              totalPrice: item.totalPrice,
            })),
          },
        },
      });
    } catch (dbErr) {
      console.error("Could not persist checkout order:", dbErr);
      return NextResponse.json(
        { error: "The order could not be saved to the store database. Please retry when the database is available." },
        { status: 503 }
      );
    }

    // 4. Handle WhatsApp Order Channel
    if (paymentChannel === "WHATSAPP") {
      const whatsappUrl = generateWhatsAppOrderUrl(
        {
          orderNumber,
          customerName,
          customerPhone,
          customerEmail: customerEmail?.trim() || null,
          address,
          city,
          state,
          subtotal: calculation.subtotal,
          deliveryFee: calculation.deliveryFee,
          totalAmount: calculation.totalAmount,
          notes: orderNotes,
          isPickup,
          items: calculation.items.map((i) => ({
            name: i.name,
            variantLabel: i.variantLabel,
            quantity: i.quantity,
            totalPrice: i.totalPrice,
          })),
        },
        settings.whatsappNumber,
        settings.brandName
      );

      // Send confirmation email if email was provided
      if (customerEmail && customerEmail.trim()) {
        sendOrderConfirmationEmail({
          orderNumber,
          customerName,
          customerEmail: customerEmail.trim(),
          customerPhone,
          address,
          city,
          state,
          subtotal: calculation.subtotal,
          deliveryFee: calculation.deliveryFee,
          totalAmount: calculation.totalAmount,
          channel: "WHATSAPP",
          items: calculation.items,
          createdAt: new Date(),
        }).catch((e) => console.error("Email send failed:", e));
      }

      return NextResponse.json({
        success: true,
        orderNumber,
        channel: "WHATSAPP",
        whatsappUrl,
        totalAmount: calculation.totalAmount,
      });
    }

    // 5. Handle Paystack Channel (Feature flagged)
    if (!customerEmail) {
      return NextResponse.json(
        { error: "Email address is required for Paystack payments." },
        { status: 400 }
      );
    }

    const host = req.headers.get("host") || "localhost:3000";
    const protocol = req.headers.get("x-forwarded-proto") || "http";
    const callbackUrl = `${protocol}://${host}/checkout/verify?reference=${reference}`;

    const paystackResult = await initializePaystackPayment({
      email: customerEmail,
      amountInNaira: calculation.totalAmount,
      reference,
      callbackUrl,
      metadata: {
        orderNumber,
        customerName,
        customerPhone,
        state,
      },
    });

    if (!paystackResult.status || !paystackResult.data) {
      return NextResponse.json(
        { error: paystackResult.message || "Failed to initialize payment gateway" },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      orderNumber,
      channel: "PAYSTACK",
      authorizationUrl: paystackResult.data.authorization_url,
      accessCode: paystackResult.data.access_code,
      reference,
      totalAmount: calculation.totalAmount,
    });
  } catch (error) {
    console.error("Checkout error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Checkout processing failed" },
      { status: 500 }
    );
  }
}
