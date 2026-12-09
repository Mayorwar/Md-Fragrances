import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MessageSquare, Clock, MapPin, Building, CheckCircle2 } from "lucide-react";
import prisma from "@/lib/prisma";
import { formatNaira, formatDate } from "@/lib/formatters";
import { generateWhatsAppOrderUrl } from "@/lib/whatsapp";
import { getSiteSettings } from "@/lib/settings";
import { getCMS, DEFAULT_BRAND } from "@/lib/cms";

export const dynamic = "force-dynamic";

interface ConfirmationPageProps {
  params: {
    orderNumber: string;
  };
}

function getStatusLabel(status: string): string {
  switch (status) {
    case "PENDING":
    case "PENDING_WHATSAPP":
      return "Awaiting confirmation";
    case "CONFIRMED":
      return "Confirmed — Ready for transfer";
    case "PAID":
      return "Transfer received";
    case "PROCESSING":
      return "Preparing your order";
    case "SHIPPED":
      return "Shipped";
    case "DELIVERED":
      return "Delivered";
    case "CANCELLED":
      return "Cancelled";
    default:
      return "Awaiting confirmation";
  }
}

export default async function OrderConfirmationPage({ params }: ConfirmationPageProps) {
  const [order, settings, brand] = await Promise.all([
    prisma.order.findUnique({
      where: { orderNumber: params.orderNumber },
      include: { items: true },
    }),
    getSiteSettings(),
    getCMS("cms_brand", DEFAULT_BRAND),
  ]);

  if (!order) {
    notFound();
  }

  const storeName = brand?.name || settings.brandName;
  const whatsappUrl = generateWhatsAppOrderUrl(
    {
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      customerEmail: order.customerEmail,
      address: order.address,
      city: order.city,
      state: order.state,
      subtotal: order.subtotal,
      deliveryFee: order.deliveryFee,
      totalAmount: order.totalAmount,
      notes: order.orderNotes || undefined,
      items: order.items.map((i) => ({
        name: i.productName,
        variantLabel: i.variantLabel,
        quantity: i.quantity,
        totalPrice: i.totalPrice,
      })),
    },
    settings.whatsappNumber,
    storeName
  );

  const statusText = getStatusLabel(order.orderStatus);
  const isFulfilled = ["CONFIRMED", "PAID", "PROCESSING", "SHIPPED", "DELIVERED"].includes(order.orderStatus);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="liquid-glass rounded-3xl overflow-hidden">
        {/* Banner */}
        <div className="bg-gradient-to-br from-[#2B1A10] via-[#382216] to-[#4A2C17] text-white p-8 sm:p-10 text-center space-y-3 relative overflow-hidden">
          <div className="pointer-events-none absolute -top-16 right-1/4 w-64 h-64 rounded-full bg-[#A67B5B]/20 blur-3xl" />
          <div className="relative w-14 h-14 bg-white/12 border border-white/25 backdrop-blur-md text-brand-100 rounded-2xl flex items-center justify-center mx-auto">
            {isFulfilled ? <CheckCircle2 className="w-7 h-7" /> : <Clock className="w-7 h-7" />}
          </div>
          <h1 className="relative text-2xl sm:text-3xl font-extrabold tracking-tight">
            Order Received
          </h1>
          <p className="relative text-sm text-stone-200/90 max-w-md mx-auto">
            Thank you for ordering from {storeName}. Your fragrance order is registered and currently {statusText.toLowerCase()}.
          </p>
        </div>

        {/* Order Details Body */}
        <div className="p-6 sm:p-8 space-y-6">
          {/* Status Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 liquid-glass-subtle rounded-2xl text-xs">
            <div>
              <span className="text-stone-500 font-medium block">Order Number</span>
              <span className="font-bold text-stone-900 mt-0.5 block">{order.orderNumber}</span>
            </div>
            <div>
              <span className="text-stone-500 font-medium block">Status</span>
              <span className="font-bold text-brand mt-0.5 block uppercase">
                {statusText}
              </span>
            </div>
            <div>
              <span className="text-stone-500 font-medium block">Date</span>
              <span className="font-bold text-stone-900 mt-0.5 block">
                {formatDate(order.createdAt)}
              </span>
            </div>
            <div>
              <span className="text-stone-500 font-medium block">Total</span>
              <span className="font-extrabold text-brand mt-0.5 block">
                {formatNaira(order.totalAmount)}
              </span>
            </div>
          </div>

          {/* WhatsApp Primary Action */}
          <div className="p-5 liquid-glass-subtle rounded-2xl border-brand/25 space-y-3 text-center sm:text-left sm:flex sm:items-center sm:justify-between sm:gap-4 sm:space-y-0">
            <div className="space-y-1">
              <h2 className="text-sm font-bold text-stone-900 flex items-center justify-center sm:justify-start gap-1.5">
                <MessageSquare className="w-4 h-4 text-brand" />
                Complete Your Order on WhatsApp
              </h2>
              <p className="text-xs text-stone-600 leading-relaxed">
                If WhatsApp didn't open automatically, tap below to send your pre-filled order details to our concierge.
              </p>
            </div>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 liquid-glass-button text-white text-xs font-bold rounded-full transition whitespace-nowrap"
            >
              <MessageSquare className="w-4 h-4" /> Send order on WhatsApp
            </a>
          </div>

          {/* Bank Transfer Payment Details */}
          <div className="p-6 bg-amber-50/70 backdrop-blur-md border border-amber-200/80 rounded-2xl space-y-3">
            <div className="flex items-center gap-2 text-amber-900">
              <Building className="w-5 h-5 text-brand" />
              <h2 className="text-sm font-bold uppercase tracking-wider">
                Bank Transfer Payment Details
              </h2>
            </div>

            <p className="text-xs text-amber-900/90 leading-relaxed">{settings.paymentNote}</p>

            <div className="bg-white/85 backdrop-blur-sm p-4 rounded-xl border border-amber-200/60 divide-y divide-stone-100 text-xs">
              <div className="py-2 flex justify-between items-center">
                <span className="text-stone-500 font-medium">Bank Name</span>
                <span className="font-bold text-stone-900">{settings.bankName}</span>
              </div>
              <div className="py-2 flex justify-between items-center">
                <span className="text-stone-500 font-medium">Account Number</span>
                <span className="font-mono font-extrabold text-sm text-stone-950 tracking-wider">
                  {settings.accountNumber}
                </span>
              </div>
              <div className="py-2 flex justify-between items-center">
                <span className="text-stone-500 font-medium">Account Name</span>
                <span className="font-bold text-stone-900">{settings.accountName}</span>
              </div>
              <div className="py-2 flex justify-between items-center">
                <span className="text-stone-500 font-medium">Reference</span>
                <span className="font-mono text-stone-700">{order.orderNumber}</span>
              </div>
            </div>
          </div>

          {/* Ordered Items Summary */}
          {order.items.length > 0 && (
            <div className="p-5 liquid-glass-subtle rounded-2xl space-y-3 text-xs">
              <h2 className="font-bold text-stone-900 uppercase tracking-wider">
                Ordered Fragrances
              </h2>
              <div className="divide-y divide-stone-200/60">
                {order.items.map((item) => (
                  <div key={item.id} className="py-2.5 flex justify-between items-center">
                    <div>
                      <p className="font-semibold text-stone-900">{item.productName}</p>
                      {item.variantLabel && (
                        <p className="text-stone-500 text-[11px]">{item.variantLabel}</p>
                      )}
                      <p className="text-stone-500 text-[11px]">Qty: {item.quantity}</p>
                    </div>
                    <span className="font-bold text-stone-900">{formatNaira(item.totalPrice)}</span>
                  </div>
                ))}
              </div>

              <div className="pt-2.5 border-t border-stone-200/70 space-y-1 text-stone-600">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span className="font-semibold text-stone-900">{formatNaira(order.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Delivery ({order.state}):</span>
                  <span className="font-semibold text-stone-900">
                    {order.deliveryFee === 0 ? "FREE" : formatNaira(order.deliveryFee)}
                  </span>
                </div>
                <div className="flex justify-between font-extrabold text-stone-950 pt-1.5 border-t border-stone-200/70 text-sm">
                  <span>Total:</span>
                  <span className="text-brand">{formatNaira(order.totalAmount)}</span>
                </div>
              </div>
            </div>
          )}

          {/* Delivery Destination */}
          <div className="p-5 liquid-glass-subtle rounded-2xl space-y-1.5 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-stone-900 uppercase tracking-wider">
              <MapPin className="w-4 h-4 text-brand" />
              Delivery Destination
            </div>
            <p className="text-stone-700 leading-relaxed">
              <strong>{order.customerName}</strong> ({order.customerPhone})
              <br />
              {order.address}, {order.city}, {order.state}, Nigeria
            </p>
          </div>

          {/* Action Links */}
          <div className="pt-2 flex flex-col sm:flex-row gap-3">
            <Link
              href="/shop"
              className="flex-1 py-3 px-4 bg-stone-900 hover:bg-black text-white text-center text-xs font-semibold rounded-full transition"
            >
              Continue Shopping
            </Link>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 py-3 px-4 liquid-glass-pill text-stone-900 hover:text-brand text-center text-xs font-semibold rounded-full flex items-center justify-center gap-2 transition"
            >
              <MessageSquare className="w-4 h-4 text-brand" /> Chat with Us on WhatsApp
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
