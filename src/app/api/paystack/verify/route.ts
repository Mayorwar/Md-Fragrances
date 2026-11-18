import { NextRequest, NextResponse } from "next/server";
import { verifyPaystackPayment } from "@/lib/paystack";
import prisma from "@/lib/prisma";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { isPaystackEnabled } from "@/config/payment";

export async function GET(req: NextRequest) {
  // Feature flag check
  if (!isPaystackEnabled()) {
    return NextResponse.json(
      { error: "Paystack payments are currently disabled." },
      { status: 404 }
    );
  }

  const { searchParams } = new URL(req.url);
  const reference = searchParams.get("reference");

  if (!reference) {
    return NextResponse.json({ error: "Transaction reference is required" }, { status: 400 });
  }

  try {
    // 1. Verify with Paystack server-side. NEVER trust client status.
    const verifyResult = await verifyPaystackPayment(reference);

    if (!verifyResult.status || verifyResult.data?.status !== "success") {
      return NextResponse.json(
        {
          success: false,
          error: "Payment verification failed or payment was not completed.",
          details: verifyResult.data?.status,
        },
        { status: 400 }
      );
    }

    // 2. Fetch order from DB and update status
    let order = null;
    try {
      order = await prisma.order.findFirst({
        where: { paymentReference: reference },
        include: { items: true },
      });

      if (order && order.paymentStatus !== "PAID") {
        // Mark as paid
        await prisma.order.update({
          where: { id: order.id },
          data: {
            paymentStatus: "PAID",
            orderStatus: "PAID",
            stockDeducted: true,
          },
        });

        // Reduce stock atomically for each ordered product variant if not already deducted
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

        // Send order confirmation email if email exists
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
          }).catch((e) => console.error("Verify email send error:", e));
        }
      }
    } catch (dbErr) {
      console.warn("Could not query DB during verify, simulation mode:", dbErr);
    }

    return NextResponse.json({
      success: true,
      orderNumber: order?.orderNumber || `MD-SIM-${reference.slice(-5)}`,
      reference,
    });
  } catch (error) {
    console.error("Paystack verify error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Payment verification failed" },
      { status: 500 }
    );
  }
}
