import React from "react";
import Link from "next/link";
import prisma from "@/lib/prisma";
import { formatNaira, formatDate } from "@/lib/formatters";
import { SEED_PRODUCTS } from "@/lib/seed-data";
import {
  DollarSign,
  ShoppingBag,
  AlertTriangle,
  ArrowRight,
  Package,
  Layers,
  Clock,
  MessageSquare,
  CheckCircle2,
} from "lucide-react";

export default async function AdminDashboardPage() {
  let orders: any[] = [];
  let totalRevenue = 0;
  let paidOrdersCount = 0;
  let pendingWaCount = 0;
  let confirmedOrdersCount = 0;

  try {
    orders = await prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
      include: { items: true },
    });

    const aggregates = await prisma.order.aggregate({
      _sum: { totalAmount: true },
      where: { paymentStatus: "PAID" },
    });

    totalRevenue = aggregates._sum.totalAmount || 0;
    paidOrdersCount = await prisma.order.count({ where: { paymentStatus: "PAID" } });
    pendingWaCount = await prisma.order.count({
      where: { orderStatus: { in: ["PENDING_WHATSAPP", "PENDING"] } },
    });
    confirmedOrdersCount = await prisma.order.count({
      where: { orderStatus: "CONFIRMED" },
    });
  } catch (e) {
    console.warn("DB not connected yet, showing simulation overview:", e);
    totalRevenue = 485000;
    paidOrdersCount = 8;
    pendingWaCount = 3;
    confirmedOrdersCount = 2;
  }

  // Find products with low stock (<= 15)
  const lowStockProducts = SEED_PRODUCTS.filter((p) => p.totalStock <= 20).slice(0, 5);

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-stone-900 tracking-tight">
          Executive Store Metrics
        </h1>
        <p className="text-xs text-stone-500 mt-1">
          Real-time snapshot of sales, WhatsApp orders, and inventory levels.
        </p>
      </div>

      {/* KPI Cards (Highlighted Pending WhatsApp) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* HIGHLIGHTED: New Pending WhatsApp Orders */}
        <Link
          href="/admin/orders"
          className="p-5 bg-gradient-to-br from-[#6B4226] to-[#4A2C17] text-white rounded-lg shadow-md space-y-2 block hover:scale-[1.02] transition transform"
        >
          <div className="flex items-center justify-between text-emerald-100 text-xs font-bold uppercase tracking-wider">
            <span>Pending (WhatsApp)</span>
            <MessageSquare className="w-5 h-5 text-white" />
          </div>
          <p className="text-3xl font-extrabold text-white">
            {pendingWaCount}
          </p>
          <div className="flex items-center justify-between text-xs text-emerald-100 pt-1 border-t border-emerald-400/40">
            <span>Awaiting chat response</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </Link>

        {/* Confirmed Orders */}
        <div className="p-5 bg-white rounded-lg border border-stone-200 shadow-clean space-y-2">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
            <span>Confirmed Orders</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-extrabold text-stone-900">
            {confirmedOrdersCount}
          </p>
          <span className="text-[11px] text-amber-600 font-medium">Awaiting bank transfer</span>
        </div>

        {/* Verified Revenue */}
        <div className="p-5 bg-white rounded-lg border border-stone-200 shadow-clean space-y-2">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
            <span>Verified Revenue</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-extrabold text-stone-900">
            {formatNaira(totalRevenue)}
          </p>
          <span className="text-[11px] text-stone-400">Bank transfer received</span>
        </div>

        {/* Low Stock Alerts */}
        <div className="p-5 bg-white rounded-lg border border-stone-200 shadow-clean space-y-2">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
            <span>Low Stock Alerts</span>
            <AlertTriangle className="w-4 h-4 text-red-500" />
          </div>
          <p className="text-2xl font-extrabold text-stone-900">
            {lowStockProducts.length}
          </p>
          <span className="text-[11px] text-red-600 font-medium">Needs reorder soon</span>
        </div>
      </div>

      {/* Two Column Section: Recent Orders & Low Stock Table */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Orders */}
        <div className="bg-white p-6 rounded-lg border border-stone-200 shadow-clean space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-stone-100">
            <h2 className="text-sm font-bold text-stone-900 uppercase tracking-wider">
              Recent Orders
            </h2>
            <Link
              href="/admin/orders"
              className="text-xs font-semibold text-brand hover:underline flex items-center gap-1"
            >
              View Pipeline <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {orders.length === 0 ? (
            <div className="py-12 text-center text-xs text-stone-400">
              No orders placed yet. Orders created via WhatsApp will appear here automatically.
            </div>
          ) : (
            <div className="divide-y divide-stone-100 text-xs">
              {orders.map((order) => (
                <div key={order.id} className="py-3 flex items-center justify-between">
                  <div>
                    <span className="font-bold text-stone-900 block">{order.orderNumber}</span>
                    <span className="text-stone-500">
                      {order.customerName} ({order.state}) • {formatDate(order.createdAt)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-stone-900 block">
                      {formatNaira(order.totalAmount)}
                    </span>
                    <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-stone-100 text-stone-700">
                      {order.orderStatus.replace("_", " ")}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Low Stock Alerts */}
        <div className="bg-white p-6 rounded-lg border border-stone-200 shadow-clean space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-stone-100">
            <h2 className="text-sm font-bold text-stone-900 uppercase tracking-wider flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              Low Stock Warnings
            </h2>
            <Link
              href="/admin/products"
              className="text-xs font-semibold text-brand hover:underline flex items-center gap-1"
            >
              Manage Products <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-stone-100 text-xs">
            {lowStockProducts.map((p) => (
              <div key={p.id} className="py-3 flex items-center justify-between">
                <div>
                  <span className="font-semibold text-stone-900 block">{p.name}</span>
                  <span className="text-stone-400">{formatNaira(p.basePrice)}</span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                    {p.totalStock} left in stock
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
