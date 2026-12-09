import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

const orderStatus = z.enum(["PENDING", "PENDING_WHATSAPP", "CONFIRMED", "PAID", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"]);

export async function GET() {
  if (!await getAdminSession()) return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
  try {
    const [orders, triggerSetting] = await Promise.all([
      prisma.order.findMany({ orderBy: { createdAt: "desc" }, include: { items: true } }),
      prisma.siteSetting.findUnique({ where: { key: "stock_reduction_trigger" } }),
    ]);
    return NextResponse.json({ success: true, orders, stockTrigger: (triggerSetting?.value as string) || "PAID" }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Fetch orders failed:", error);
    return NextResponse.json({ error: "Failed to fetch orders from PostgreSQL." }, { status: 503 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!await getAdminSession()) return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (body?.updateStockTrigger !== undefined) {
    const parsed = z.object({ updateStockTrigger: z.enum(["PAID", "CONFIRMED"]) }).safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Choose PAID or CONFIRMED as the stock trigger." }, { status: 400 });
    try {
      const trigger = parsed.data.updateStockTrigger;
      await prisma.siteSetting.upsert({ where: { key: "stock_reduction_trigger" }, update: { value: trigger }, create: { key: "stock_reduction_trigger", value: trigger } });
      return NextResponse.json({ success: true, stockTrigger: trigger });
    } catch (error) {
      console.error("Stock trigger update failed:", error);
      return NextResponse.json({ error: "Could not save the stock trigger setting." }, { status: 503 });
    }
  }

  const notes = z.object({ orderId: z.string().min(1), orderNotes: z.string().max(2000) }).safeParse(body);
  if (notes.success) {
    try {
      const order = await prisma.order.update({ where: { id: notes.data.orderId }, data: { orderNotes: notes.data.orderNotes.trim() || null }, include: { items: true } });
      revalidatePath(`/order-confirmation/${order.orderNumber}`);
      return NextResponse.json({ success: true, order, message: "Order note saved." });
    } catch (error) {
      const code = (error as { code?: string }).code;
      return NextResponse.json({ error: code === "P2025" ? "Order not found." : "Order note could not be saved." }, { status: code === "P2025" ? 404 : 503 });
    }
  }

  const parsed = z.object({ orderId: z.string().min(1), orderStatus }).safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Order id and a valid status are required." }, { status: 400 });

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id: parsed.data.orderId }, include: { items: true } });
      if (!order) throw new Error("ORDER_NOT_FOUND");
      const triggerSetting = await tx.siteSetting.findUnique({ where: { key: "stock_reduction_trigger" } });
      const stockTrigger = (triggerSetting?.value as string) || "PAID";
      const status = parsed.data.orderStatus;
      const shouldDeductStock = !order.stockDeducted && (stockTrigger === "CONFIRMED" ? ["CONFIRMED", "PAID", "PROCESSING", "SHIPPED"].includes(status) : ["PAID", "PROCESSING", "SHIPPED"].includes(status));
      const shouldRestoreStock = order.stockDeducted && status === "CANCELLED";
      const direction = shouldDeductStock ? -1 : shouldRestoreStock ? 1 : 0;
      if (direction) for (const item of order.items) {
        if (item.variantId) await tx.productVariant.update({ where: { id: item.variantId }, data: { stock: { [direction < 0 ? "decrement" : "increment"]: item.quantity } } });
        await tx.product.update({ where: { id: item.productId }, data: { totalStock: { [direction < 0 ? "decrement" : "increment"]: item.quantity } } });
      }
      const saved = await tx.order.update({ where: { id: order.id }, data: {
        orderStatus: status,
        paymentStatus: status === "PAID" ? "PAID" : order.paymentStatus,
        stockDeducted: shouldDeductStock ? true : shouldRestoreStock ? false : order.stockDeducted,
      }, include: { items: true } });
      return saved;
    });
    revalidatePath(`/order-confirmation/${updated.orderNumber}`);
    return NextResponse.json({ success: true, order: updated, message: "Order status saved." });
  } catch (error) {
    if (error instanceof Error && error.message === "ORDER_NOT_FOUND") return NextResponse.json({ error: "Order not found." }, { status: 404 });
    console.error("Order status update failed:", error);
    return NextResponse.json({ error: "Order status could not be saved. No stock changes were committed." }, { status: 503 });
  }
}
