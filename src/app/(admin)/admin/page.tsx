import React from "react";
import Link from "next/link";
import prisma from "@/lib/prisma";
import { formatNaira, formatDate } from "@/lib/formatters";
import {
  DollarSign,
  AlertTriangle,
  ArrowRight,
  Clock,
  MessageSquare,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  let orders: any[] = [];
  let lowStockProducts: { id: string; name: string; basePrice: number; totalStock: number }[] = [];
  let totalRevenue = 0;
  let paidOrdersCount = 0;
  let pendingWaCount = 0;
  let confirmedOrdersCount = 0;
  let dbError = false;

  try {
    const [recentOrders, aggregates, paidCount, pendingCount, confirmedCount, lowStock] =
      await Promise.all([
        prisma.order.findMany({
          orderBy: { createdAt: "desc" },
          take: 10,
          include: { items: true },
        }),
        prisma.order.aggregate({
          _sum: { totalAmount: true },
          where: { paymentStatus: "PAID" },
        }),
        prisma.order.count({ where: { paymentStatus: "PAID" } }),
        prisma.order.count({
          where: { orderStatus: { in: ["PENDING_WHATSAPP", "PENDING"] } },
        }),
        prisma.order.count({
          where: { orderStatus: "CONFIRMED" },
        }),
        prisma.product.findMany({
          where: { isActive: true, totalStock: { lte: 10 } },
          orderBy: { totalStock: "asc" },
          take: 5,
          select: { id: true, name: true, basePrice: true, totalStock: true },
        }),
      ]);

    orders = recentOrders;
    totalRevenue = aggregates._sum.totalAmount || 0;
    paidOrdersCount = paidCount;
    pendingWaCount = pendingCount;
    confirmedOrdersCount = confirmedCount;
    lowStockProducts = lowStock;
  } catch (e) {
    console.error("Admin dashboard DB query failed:", e);
    dbError = true;
  }

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-stone-900 tracking-tight">
          Executive Store Metrics
        </h1>
        <p className="text-xs text-stone-500 mt-1">
          Real-time snapshot of sales, WhatsApp orders, and perfume inventory levels.
        </p>
      </div>

      {dbError && (
        <div role="alert" className="p-4 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
          Could not load live metrics from PostgreSQL. Verify the database connection and refresh.
        </div>
      )}

      {/* KPI Cards (Highlighted Pending WhatsApp) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* HIGHLIGHTED: New Pending WhatsApp Orders */}
        <Link
          href="/admin/orders"
          className="p-5 bg-gradient-to-br from-[#6B4226] to-[#4A2C17] text-white rounded-xl shadow-md space-y-2 block hover:scale-[1.02] transition transform"
        >
          <div className="flex items-center justify-between text-brand-100 text-xs font-bold uppercase tracking-wider">
            <span>Pending (WhatsApp)</span>
            <MessageSquare className="w-5 h-5 text-white" />
          </div>
          <p className="text-3xl font-extrabold text-white">{pendingWaCount}</p>
          <div className="flex items-center justify-between text-xs text-brand-100 pt-1 border-t border-white/20">
            <span>Awaiting chat response</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </Link>

        {/* Confirmed Orders */}
        <div className="p-5 bg-white rounded-xl border border-stone-200 shadow-clean space-y-2">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
            <span>Confirmed Orders</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-extrabold text-stone-900">{confirmedOrdersCount}</p>
          <span className="text-[11px] text-amber-600 font-medium">Awaiting bank transfer</span>
        </div>

        {/* Verified Revenue */}
        <div className="p-5 bg-white rounded-xl border border-stone-200 shadow-clean space-y-2">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
            <span>Verified Revenue</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-extrabold text-stone-900">{formatNaira(totalRevenue)}</p>
          <span className="text-[11px] text-stone-400">
            {paidOrdersCount} paid {paidOrdersCount === 1 ? "order" : "orders"}
          </span>
        </div>

        {/* Low Stock Alerts */}
        <div className="p-5 bg-white rounded-xl border border-stone-200 shadow-clean space-y-2">
          <div className="flex items-center justify-between text-stone-500 text-xs font-semibold">
            <span>Low Stock Alerts</span>
            <AlertTriangle className="w-4 h-4 text-red-500" />
          </div>
          <p className="text-2xl font-extrabold text-stone-900">{lowStockProducts.length}</p>
          <span className="text-[11px] text-red-600 font-medium">10 bottles or fewer</span>
        </div>
      </div>

      {/* Two Column Section: Recent Orders & Low Stock Table */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Orders */}
        <div className="bg-white p-6 rounded-xl border border-stone-200 shadow-clean space-y-4">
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
        <div className="bg-white p-6 rounded-xl border border-stone-200 shadow-clean space-y-4">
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

          {lowStockProducts.length === 0 ? (
            <div className="py-12 text-center text-xs text-stone-400">
              No low-stock fragrance alerts right now.
            </div>
          ) : (
            <div className="divide-y divide-stone-100 text-xs">
              {lowStockProducts.map((p) => (
                <div key={p.id} className="py-3 flex items-center justify-between">
                  <div>
                    <span className="font-semibold text-stone-900 block">{p.name}</span>
                    <span className="text-stone-400">{formatNaira(p.basePrice)}</span>
                  </div>
                  <div className="text-right">
                    <span
                      className={`font-bold px-2 py-0.5 rounded border ${
                        p.totalStock === 0
                          ? "text-red-700 bg-red-50 border-red-200"
                          : "text-amber-700 bg-amber-50 border-amber-200"
                      }`}
                    >
                      {p.totalStock === 0 ? "Out of stock" : `${p.totalStock} left in stock`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
