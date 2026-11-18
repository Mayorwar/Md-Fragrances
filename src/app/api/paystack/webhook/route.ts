import { NextRequest, NextResponse } from "next/server";
import { verifyPaystackWebhookSignature } from "@/lib/paystack";
import prisma from "@/lib/prisma";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { isPaystackEnabled } from "@/config/payment";

export async function POST(req: NextRequest) {
  // Feature flag check
  if (!isPaystackEnabled()) {
    return NextResponse.json(
      { error: "Paystack payments are currently disabled." },
      { status: 404 }
    );
  }

  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-paystack-signature");

    // 1. Verify HMAC SHA512 signature
    if (!verifyPaystackWebhookSignature(rawBody, signature)) {
      return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
    }

    const event = JSON.parse(rawBody);

    if (event.event === "charge.success") {
      const data = event.data;
      const reference = data.reference;

      const order = await prisma.order.findFirst({
        where: { paymentReference: reference },
        include: { items: true },
      });

      if (order && order.paymentStatus !== "PAID") {
        await prisma.order.update({
          where: { id: order.id },
          data: {
            paymentStatus: "PAID",
            orderStatus: "PAID",
            stockDeducted: true,
          },
        });

        // Decrement stock only after payment is verified if not already deducted
        if (!order.stockDeducted) {
          for (const item of order.items) {
            if (item.variantId) {
              await prisma.productVariant
                .update({
                  where: { id: item.variantId },
                  data: { stock: { decrement: item.quantity } },
                })
                .catch(() => {});
            }
            await prisma.product
              .update({
                where: { id: item.productId },
                data: { totalStock: { decrement: item.quantity } },
              })
              .catch(() => {});
          }
        }

        // Send confirmation email if email exists
        if (order.customerEmail) {
          sendOrderConfirmationEmail({
            orderNumber: order.orderNumber,
            customerName: order.customerName,
            customerEmail: order.customerEmail,
            customerPhone: order.customerPhone,
            address: order.address,
            city: order.city,
            state: order.state,
            subtotal: order.subtotal,
            deliveryFee: order.deliveryFee,
            totalAmount: order.totalAmount,
            channel: "PAYSTACK",
            items: order.items.map((i) => ({
              name: i.productName,
              variantLabel: i.variantLabel,
              quantity: i.quantity,
              unitPrice: i.unitPrice,
              totalPrice: i.totalPrice,
            })),
            createdAt: order.createdAt,
          }).catch((e) => console.error("Webhook email error:", e));
        }
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Paystack webhook error:", error);
    return NextResponse.json({ error: "Webhook error" }, { status: 500 });
  }
}
