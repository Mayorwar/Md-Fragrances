"use client";

import React, { useState, useEffect } from "react";
import { formatNaira, formatDate } from "@/lib/formatters";
import { generateAdminCustomerChatUrl } from "@/lib/whatsapp";
import { BRAND_CONFIG } from "@/config/brand";
import {
  ShoppingBag,
  Filter,
  CheckCircle2,
  Clock,
  Truck,
  Package,
  MessageSquare,
  AlertCircle,
  CreditCard,
  Settings,
  ArrowRight,
  Phone,
} from "lucide-react";

interface AdminOrderView {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  address: string;
  city: string;
  state: string;
  totalAmount: number;
  deliveryFee: number;
  paymentStatus: "PENDING" | "PAID" | "FAILED";
  orderStatus:
    | "PENDING"
    | "PENDING_WHATSAPP"
    | "CONFIRMED"
    | "PAID"
    | "PROCESSING"
    | "SHIPPED"
    | "DELIVERED"
    | "CANCELLED";
  channel: "PAYSTACK" | "WHATSAPP";
  stockDeducted?: boolean;
  createdAt: string;
  items: {
    productName?: string;
    name?: string;
    variantLabel?: string | null;
    quantity: number;
    totalPrice: number;
  }[];
}

const SAMPLE_ADMIN_ORDERS: AdminOrderView[] = [
  {
    id: "ord_1",
    orderNumber: "MD-261101-7F89A",
    customerName: "Babatunde Adeleke",
    customerPhone: "0803 456 7890",
    customerEmail: "babatunde@example.com",
    address: "14 Admiralty Way, Lekki Phase 1",
    city: "Lekki",
    state: "Lagos",
    totalAmount: 80500,
    deliveryFee: 2500,
    paymentStatus: "PAID",
    orderStatus: "PAID",
    channel: "WHATSAPP",
    stockDeducted: true,
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
    items: [
      { productName: "Oud Noir Extrait", variantLabel: "Volume: 100ml", quantity: 1, totalPrice: 78000 },
    ],
  },
  {
    id: "ord_2",
    orderNumber: "MD-261101-2C45E",
    customerName: "Chioma Okonjo",
    customerPhone: "0802 987 6543",
    customerEmail: "chioma.o@example.com",
    address: "Plot 402, Garki 2",
    city: "Abuja",
    state: "Abuja (FCT)",
    totalAmount: 46000,
    deliveryFee: 4000,
    paymentStatus: "PENDING",
    orderStatus: "CONFIRMED",
    channel: "WHATSAPP",
    stockDeducted: true,
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
    items: [
      { productName: "Smoked Vetiver & Amber", variantLabel: "Volume: 50ml", quantity: 1, totalPrice: 42000 },
    ],
  },
  {
    id: "ord_3",
    orderNumber: "MD-261101-9X11B",
    customerName: "Emeka Nnamdi",
    customerPhone: "0814 333 2211",
    customerEmail: null,
    address: "12 Trans Amadi Road",
    city: "Port Harcourt",
    state: "Rivers",
    totalAmount: 70000,
    deliveryFee: 5000,
    paymentStatus: "PENDING",
    orderStatus: "PENDING_WHATSAPP",
    channel: "WHATSAPP",
    stockDeducted: false,
    createdAt: new Date(Date.now() - 3600000 * 8).toISOString(),
    items: [
      { productName: "Royal Leather & Tonka", variantLabel: "Volume: 50ml", quantity: 1, totalPrice: 65000 },
    ],
  },
];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrderView[]>(SAMPLE_ADMIN_ORDERS);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [stockTrigger, setStockTrigger] = useState<"PAID" | "CONFIRMED">("PAID");
  const [settingLoading, setSettingLoading] = useState(false);
  const [brandName,setBrandName]=useState(BRAND_CONFIG.name);

  // Load real orders from server
  useEffect(() => {
    fetch("/api/settings").then(r=>r.json()).then(d=>{if(d.settings?.brandName)setBrandName(d.settings.brandName)}).catch(()=>{});
    fetch("/api/admin/orders")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.orders?.length > 0) {
          setOrders(data.orders);
        }
        if (data.stockTrigger) {
          setStockTrigger(data.stockTrigger);
        }
      })
      .catch((err) => console.warn("Using sample orders fallback:", err));
  }, []);

  const filteredOrders = orders.filter((o) => {
    if (statusFilter === "ALL") return true;
    if (statusFilter === "PENDING_WHATSAPP") return o.orderStatus === "PENDING_WHATSAPP" || o.orderStatus === "PENDING";
    return o.orderStatus === statusFilter;
  });

  const updateStatus = async (
    orderId: string,
    newStatus: AdminOrderView["orderStatus"]
  ) => {
    setUpdatingId(orderId);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, orderStatus: newStatus }),
      });

      const data = await res.json();
      if (data.success && data.order) {
        setOrders((prev) =>
          prev.map((o) => (o.id === orderId ? { ...o, ...data.order } : o))
        );
      } else {
        setOrders((prev) =>
          prev.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  orderStatus: newStatus,
                  paymentStatus: newStatus === "PAID" ? "PAID" : o.paymentStatus,
                }
              : o
          )
        );
      }
    } catch (e) {
      console.error(e);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, orderStatus: newStatus } : o))
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleStockTriggerChange = async (trigger: "PAID" | "CONFIRMED") => {
    setSettingLoading(true);
    setStockTrigger(trigger);
    try {
      await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ updateStockTrigger: trigger }),
      });
    } catch (e) {
      console.error("Failed to update trigger setting:", e);
    } finally {
      setSettingLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 tracking-tight">
            Order Fulfillment Pipeline
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            Track and process WhatsApp orders, verify bank transfers, and update customer status.
          </p>
        </div>

        {/* Stock Reduction Setting Pill */}
        <div className="flex items-center gap-2 p-2 bg-white rounded-lg border border-stone-200 text-xs">
          <Settings className="w-3.5 h-3.5 text-stone-400" />
          <span className="text-stone-600 font-medium">Reduce stock when:</span>
          <select
            value={stockTrigger}
            onChange={(e) => handleStockTriggerChange(e.target.value as "PAID" | "CONFIRMED")}
            disabled={settingLoading}
            className="font-bold text-xs bg-stone-50 border border-stone-300 rounded px-2 py-1 outline-none text-stone-900"
          >
            <option value="PAID">Marked Paid (Default)</option>
            <option value="CONFIRMED">Marked Confirmed</option>
          </select>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-1.5 bg-white p-1 rounded-md border border-stone-200">
        {[
          { key: "ALL", label: "All Orders" },
          { key: "PENDING_WHATSAPP", label: "Pending (WhatsApp)" },
          { key: "CONFIRMED", label: "Confirmed" },
          { key: "PAID", label: "Paid" },
          { key: "PROCESSING", label: "Processing" },
          { key: "SHIPPED", label: "Shipped" },
          { key: "DELIVERED", label: "Delivered" },
          { key: "CANCELLED", label: "Cancelled" },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setStatusFilter(tab.key)}
            className={`px-3 py-1.5 text-xs font-semibold rounded transition ${
              statusFilter === tab.key
                ? "bg-stone-900 text-white"
                : "text-stone-600 hover:text-stone-900 hover:bg-stone-100"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Orders List */}
      <div className="space-y-4">
        {filteredOrders.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-lg border border-stone-200 text-xs text-stone-400">
            No orders found under this filter.
          </div>
        ) : (
          filteredOrders.map((order) => {
            const isPendingWa = order.orderStatus === "PENDING_WHATSAPP" || order.orderStatus === "PENDING";
            const replyUrl = generateAdminCustomerChatUrl(order.customerPhone, order.customerName, order.orderNumber, brandName);

            return (
              <div
                key={order.id}
                className={`bg-white rounded-lg border shadow-clean p-5 space-y-4 transition ${
                  isPendingWa ? "border-emerald-300 ring-1 ring-emerald-200" : "border-stone-200"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-stone-100 gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="font-bold text-sm text-stone-900">{order.orderNumber}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
                        isPendingWa
                          ? "bg-emerald-100 text-emerald-800"
                          : order.orderStatus === "PAID"
                          ? "bg-brand-100 text-brand-800"
                          : order.orderStatus === "CONFIRMED"
                          ? "bg-amber-100 text-amber-800"
                          : order.orderStatus === "SHIPPED"
                          ? "bg-brand-50 text-brand-700"
                          : order.orderStatus === "CANCELLED"
                          ? "bg-red-100 text-red-800"
                          : "bg-stone-100 text-stone-700"
                      }`}
                    >
                      {order.orderStatus.replace("_", " ")}
                    </span>
                    <span className="text-xs text-stone-400">• {formatDate(order.createdAt)}</span>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-extrabold text-brand mr-2">
                      {formatNaira(order.totalAmount)}
                    </span>

                    {/* Quick Action: Mark as Confirmed */}
                    {order.orderStatus !== "CONFIRMED" && order.orderStatus !== "PAID" && (
                      <button
                        type="button"
                        onClick={() => updateStatus(order.id, "CONFIRMED")}
                        disabled={updatingId === order.id}
                        className="px-2.5 py-1 text-xs font-semibold rounded bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 transition"
                      >
                        Confirm Order
                      </button>
                    )}

                    {/* Quick Action: Mark as Paid */}
                    {order.orderStatus !== "PAID" && (
                      <button
                        type="button"
                        onClick={() => updateStatus(order.id, "PAID")}
                        disabled={updatingId === order.id}
                        className="px-2.5 py-1 text-xs font-semibold rounded bg-emerald-600 hover:bg-emerald-700 text-white transition flex items-center gap-1 shadow-sm"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Mark as Paid
                      </button>
                    )}

                    {/* Reply on WhatsApp Button */}
                    <a
                      href={replyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 text-xs font-semibold rounded bg-[#6B4226] hover:bg-[#4A2C17] text-white transition flex items-center gap-1 shadow-sm"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      Reply on WhatsApp
                    </a>

                    {/* Status Dropdown */}
                    <select
                      value={order.orderStatus}
                      onChange={(e) =>
                        updateStatus(order.id, e.target.value as AdminOrderView["orderStatus"])
                      }
                      disabled={updatingId === order.id}
                      className="text-xs font-bold bg-stone-50 border border-stone-300 rounded px-2.5 py-1 outline-none focus:border-brand"
                    >
                      <option value="PENDING_WHATSAPP">Pending (WhatsApp)</option>
                      <option value="CONFIRMED">Confirmed</option>
                      <option value="PAID">Paid</option>
                      <option value="PROCESSING">Processing</option>
                      <option value="SHIPPED">Shipped</option>
                      <option value="DELIVERED">Delivered</option>
                      <option value="CANCELLED">Cancelled</option>
                    </select>
                  </div>
                </div>

                {/* Items & Customer Breakdown */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  {/* Items */}
                  <div className="space-y-2">
                    <span className="font-semibold text-stone-500 uppercase tracking-wider block">
                      Ordered Items
                    </span>
                    <ul className="space-y-1.5 divide-y divide-stone-50">
                      {order.items.map((item, idx) => (
                        <li key={idx} className="pt-1 flex justify-between items-center text-stone-800">
                          <span>
                            <strong>{item.productName || item.name}</strong>{" "}
                            {item.variantLabel ? `(${item.variantLabel})` : ""} × {item.quantity}
                          </span>
                          <span className="font-semibold">{formatNaira(item.totalPrice)}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="pt-1 text-stone-400 text-[11px] flex justify-between">
                      <span>Includes delivery to {order.state}</span>
                      <span className="font-medium text-stone-600">{formatNaira(order.deliveryFee)}</span>
                    </div>
                  </div>

                  {/* Delivery details */}
                  <div className="p-3 bg-stone-50 rounded border border-stone-200/60 space-y-1">
                    <span className="font-semibold text-stone-700 block">Customer Information</span>
                    <p className="text-stone-800 font-medium flex items-center gap-1.5">
                      <span>{order.customerName}</span>
                      <span className="text-stone-400">•</span>
                      <a href={`tel:${order.customerPhone}`} className="text-brand hover:underline font-mono">
                        {order.customerPhone}
                      </a>
                    </p>
                    {order.customerEmail && (
                      <p className="text-stone-600">{order.customerEmail}</p>
                    )}
                    <p className="text-stone-600">
                      {order.address}, {order.city}, {order.state}
                    </p>
                    <div className="pt-1">
                      <span className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded ${
                        order.stockDeducted
                          ? "bg-amber-100 text-amber-800"
                          : "bg-stone-200 text-stone-600"
                      }`}>
                        {order.stockDeducted ? "Stock Deducted" : "Stock Not Deducted"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
