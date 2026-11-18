import React from "react";
import Link from "next/link";
import { MessageSquare, Clock, MapPin, Building } from "lucide-react";
import prisma from "@/lib/prisma";
import { formatNaira, formatDate } from "@/lib/formatters";
import { BRAND_CONFIG } from "@/config/brand";
import { buildWhatsAppUrl, generateWhatsAppOrderUrl } from "@/lib/whatsapp";
import { getSiteSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

interface ConfirmationPageProps {
  params: {
    orderNumber: string;
  };
}

export default async function OrderConfirmationPage({ params }: ConfirmationPageProps) {
  let order = null;
  const [dbOrder, settings] = await Promise.all([
    (async () => {
      try {
        return await prisma.order.findUnique({
          where: { orderNumber: params.orderNumber },
          include: { items: true },
        });
      } catch (err) {
        console.warn("DB query during order confirmation fallback:", err);
        return null;
      }
    })(),
    getSiteSettings(),
  ]);

  order = dbOrder;

  const displayOrderNumber = order ? order.orderNumber : params.orderNumber;
  const displayTotal = order ? order.totalAmount : 58000;
  const displaySubtotal = order ? order.subtotal : 54500;
  const displayDelivery = order ? order.deliveryFee : 3500;

  // Generate WhatsApp message URL using live database settings
  const whatsappUrl = order
    ? generateWhatsAppOrderUrl(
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
        settings.brandName
      )
    : buildWhatsAppUrl(settings.whatsappNumber, `Hello ${settings.brandName}, I would like to confirm order ${displayOrderNumber}.`);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="bg-white border border-stone-200 rounded-xl shadow-clean overflow-hidden">
        {/* Banner */}
        <div className="bg-[#2B1A10] text-white p-8 text-center space-y-3">
          <div className="w-14 h-14 bg-amber-500/20 text-amber-400 rounded-full flex items-center justify-center mx-auto">
            <Clock className="w-8 h-8" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Order Received
          </h1>
          <p className="text-sm text-stone-300 max-w-md mx-auto">
            Thank you for shopping with {settings.brandName}. Your order has been placed and is currently awaiting WhatsApp confirmation.
          </p>
        </div>

        {/* Order Details Body */}
        <div className="p-6 sm:p-8 space-y-6">
          {/* Status Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-stone-50 rounded-lg text-xs">
            <div>
              <span className="text-stone-400 font-medium block">Order Number</span>
              <span className="font-bold text-stone-900 mt-0.5 block">{displayOrderNumber}</span>
            </div>
            <div>
              <span className="text-stone-400 font-medium block">Status</span>
              <span className="font-bold text-amber-700 mt-0.5 block uppercase">
                Awaiting confirmation
              </span>
            </div>
            <div>
              <span className="text-stone-400 font-medium block">Date</span>
              <span className="font-bold text-stone-900 mt-0.5 block">
                {formatDate(order?.createdAt || new Date())}
              </span>
            </div>
            <div>
              <span className="text-stone-400 font-medium block">Total</span>
              <span className="font-bold text-brand mt-0.5 block">
                {formatNaira(displayTotal)}
              </span>
            </div>
          </div>

          {/* WhatsApp Primary Action (Critical if popup was blocked) */}
          <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-xl space-y-3 text-center sm:text-left sm:flex sm:items-center sm:justify-between sm:space-y-0">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-emerald-950 flex items-center justify-center sm:justify-start gap-1.5">
                <MessageSquare className="w-4 h-4 text-[#6B4226]" />
                Complete Your Order on WhatsApp
              </h3>
              <p className="text-xs text-emerald-800">
                If WhatsApp didn't open automatically, tap below to send your pre-filled order details to our team.
              </p>
            </div>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#6B4226] hover:bg-[#4A2C17] text-white text-xs font-bold rounded-lg shadow-sm transition whitespace-nowrap"
            >
              <MessageSquare className="w-4 h-4" /> Send order on WhatsApp
            </a>
          </div>

          {/* Payment Instructions (Bank Transfer from Live Settings) */}
          <div className="p-6 bg-amber-50/70 border border-amber-200/80 rounded-xl space-y-3">
            <div className="flex items-center gap-2 text-amber-900">
              <Building className="w-5 h-5 text-amber-700" />
              <h3 className="text-sm font-bold uppercase tracking-wider">
                Bank Transfer Payment Details
              </h3>
            </div>

            <p className="text-xs text-amber-800 leading-relaxed">
              {settings.paymentNote}
            </p>

            <div className="bg-white p-4 rounded-lg border border-amber-200/60 divide-y divide-stone-100 text-xs">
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
                <span className="font-mono text-stone-700">{displayOrderNumber}</span>
              </div>
            </div>
          </div>

          {/* Ordered Items Summary */}
          {order?.items && order.items.length > 0 && (
            <div className="p-4 border border-stone-200 rounded-lg space-y-3 text-xs">
              <h3 className="font-bold text-stone-900 uppercase tracking-wider">
                Ordered Items
              </h3>
              <div className="divide-y divide-stone-100">
                {order.items.map((item) => (
                  <div key={item.id} className="py-2 flex justify-between items-center">
                    <div>
                      <p className="font-semibold text-stone-900">{item.productName}</p>
                      {item.variantLabel && (
                        <p className="text-stone-400 text-[11px]">{item.variantLabel}</p>
                      )}
                      <p className="text-stone-500 text-[11px]">Qty: {item.quantity}</p>
                    </div>
                    <span className="font-bold text-stone-900">{formatNaira(item.totalPrice)}</span>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-stone-100 space-y-1 text-stone-600">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span className="font-medium text-stone-900">{formatNaira(displaySubtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Delivery ({order.state}):</span>
                  <span className="font-medium text-stone-900">
                    {displayDelivery === 0 ? "FREE" : formatNaira(displayDelivery)}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-stone-900 pt-1 border-t border-stone-100 text-sm">
                  <span>Total:</span>
                  <span className="text-brand">{formatNaira(displayTotal)}</span>
                </div>
              </div>
            </div>
          )}

          {/* Delivery Destination */}
          {order && (
            <div className="p-4 border border-stone-200 rounded-lg space-y-1.5 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-stone-900 uppercase tracking-wider">
                <MapPin className="w-4 h-4 text-brand" />
                Delivery Destination
              </div>
              <p className="text-stone-700">
                <strong>{order.customerName}</strong> ({order.customerPhone})
                <br />
                {order.address}, {order.city}, {order.state}, Nigeria
              </p>
            </div>
          )}

          {/* Action Links */}
          <div className="pt-4 flex flex-col sm:flex-row gap-3">
            <Link
              href="/shop"
              className="flex-1 py-3 px-4 bg-stone-900 hover:bg-black text-white text-center text-xs font-semibold rounded-md transition"
            >
              Continue Shopping
            </Link>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 py-3 px-4 bg-stone-100 hover:bg-stone-200 text-stone-900 text-center text-xs font-semibold rounded-md border border-stone-300 flex items-center justify-center gap-2 transition"
            >
              <MessageSquare className="w-4 h-4 text-[#6B4226]" /> Chat with Us on WhatsApp
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
