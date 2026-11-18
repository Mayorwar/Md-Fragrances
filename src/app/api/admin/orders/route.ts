import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
  }

  try {
    const orders = await prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      include: { items: true },
    });

    const triggerSetting = await prisma.siteSetting.findUnique({
      where: { key: "stock_reduction_trigger" },
    });

    const stockTrigger = (triggerSetting?.value as string) || "PAID"; // "PAID" or "CONFIRMED"

    return NextResponse.json({ success: true, orders, stockTrigger });
  } catch (error) {
    console.error("Fetch orders error:", error);
    return NextResponse.json(
      { error: "Failed to fetch orders" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
  }

  try {
    const body = await req.json();

    // Setting update: stock reduction trigger
    if (body.updateStockTrigger) {
      const trigger = body.updateStockTrigger === "CONFIRMED" ? "CONFIRMED" : "PAID";
      await prisma.siteSetting.upsert({
        where: { key: "stock_reduction_trigger" },
        update: { value: trigger },
        create: { key: "stock_reduction_trigger", value: trigger },
      });
      return NextResponse.json({ success: true, stockTrigger: trigger });
    }

    const { orderId, orderStatus } = body;

    if (!orderId || !orderStatus) {
      return NextResponse.json({ error: "orderId and orderStatus are required" }, { status: 400 });
    }

    // 1. Fetch current order with its items
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // 2. Fetch stock trigger setting ("PAID" vs "CONFIRMED")
    const triggerSetting = await prisma.siteSetting.findUnique({
      where: { key: "stock_reduction_trigger" },
    });
    const stockTrigger = (triggerSetting?.value as string) || "PAID";

    let shouldDeductStock = false;
    let shouldRestoreStock = false;

    // Check if new status triggers stock deduction
    if (!order.stockDeducted) {
      if (stockTrigger === "CONFIRMED" && (orderStatus === "CONFIRMED" || orderStatus === "PAID" || orderStatus === "PROCESSING" || orderStatus === "SHIPPED")) {
        shouldDeductStock = true;
      } else if (stockTrigger === "PAID" && (orderStatus === "PAID" || orderStatus === "PROCESSING" || orderStatus === "SHIPPED")) {
        shouldDeductStock = true;
      }
    }

    // Check if stock should be restored upon cancellation
    if (order.stockDeducted && orderStatus === "CANCELLED") {
      shouldRestoreStock = true;
    }

    // 3. Perform stock adjustment
    if (shouldDeductStock) {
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
    } else if (shouldRestoreStock) {
      for (const item of order.items) {
        if (item.variantId) {
          await prisma.productVariant
            .update({
              where: { id: item.variantId },
              data: { stock: { increment: item.quantity } },
            })
            .catch(() => {});
        }
        await prisma.product
          .update({
            where: { id: item.productId },
            data: { totalStock: { increment: item.quantity } },
          })
          .catch(() => {});
      }
    }

    // 4. Update the Order record
    const updated = await prisma.order.update({
      where: { id: orderId },
      data: {
        orderStatus,
        paymentStatus: orderStatus === "PAID" ? "PAID" : order.paymentStatus,
        stockDeducted: shouldDeductStock ? true : shouldRestoreStock ? false : order.stockDeducted,
      },
      include: { items: true },
    });

    return NextResponse.json({ success: true, order: updated });
  } catch (error) {
    console.error("Order status update error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update order status" },
      { status: 500 }
    );
  }
}
