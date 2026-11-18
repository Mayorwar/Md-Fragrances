import { Resend } from "resend";
import { BRAND_CONFIG } from "@/config/brand";
import { formatNaira, formatDate } from "@/lib/formatters";
import { getSiteSettings } from "@/lib/settings";
import { generateWhatsAppOrderUrl } from "@/lib/whatsapp";

const resendApiKey = process.env.RESEND_API_KEY;
const resend = resendApiKey ? new Resend(resendApiKey) : null;

export interface OrderEmailItem {
  name: string;
  variantLabel?: string | null;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface OrderEmailData {
  orderNumber: string;
  customerName: string;
  customerEmail?: string | null;
  customerPhone: string;
  address: string;
  city: string;
  state: string;
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  channel: "PAYSTACK" | "WHATSAPP";
  items: OrderEmailItem[];
  createdAt: Date | string;
}

export async function sendOrderConfirmationEmail(
  data: OrderEmailData
): Promise<{ success: boolean; id?: string; error?: string }> {
  if (!data.customerEmail || !data.customerEmail.trim()) {
    return { success: true, id: "skipped-no-email" };
  }

  const settings = await getSiteSettings();
  const fromEmail = process.env.RESEND_FROM_EMAIL || settings.supportEmail || "mayorsdeck83@gmail.com";
  const whatsappUrl = generateWhatsAppOrderUrl({
    orderNumber:data.orderNumber,customerName:data.customerName,customerPhone:data.customerPhone,
    address:data.address,city:data.city,state:data.state,subtotal:data.subtotal,deliveryFee:data.deliveryFee,
    totalAmount:data.totalAmount,items:data.items.map(i=>({name:i.name,variantLabel:i.variantLabel,quantity:i.quantity,totalPrice:i.totalPrice})),
  },settings.whatsappNumber,settings.brandName);

  const itemsHtml = data.items
    .map(
      (item) => `
      <tr style="border-bottom: 1px solid #E8DDD2;">
        <td style="padding: 12px 0;">
          <strong style="color: #2B1A10;">${item.name}</strong>
          ${item.variantLabel ? `<br/><span style="font-size: 13px; color: #7A6657;">Variant: ${item.variantLabel}</span>` : ""}
        </td>
        <td style="padding: 12px 0; text-align: center; color: #655142;">${item.quantity}</td>
        <td style="padding: 12px 0; text-align: right; color: #2B1A10; font-weight: 500;">${formatNaira(item.totalPrice)}</td>
      </tr>
    `
    )
    .join("");

  const emailHtml = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Order #${data.orderNumber} - Awaiting WhatsApp Confirmation</title>
      </head>
      <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #FFFDFA; margin: 0; padding: 24px; color: #2B1A10;">
        <div style="max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #E8DDD2; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(74, 44, 23, 0.05);">
          
          <!-- Header -->
          <div style="background-color: #2B1A10; padding: 28px; text-align: center;">
            <h1 style="color: #ffffff; margin: 0; font-size: 24px; letter-spacing: 0.05em;">${settings.brandName.toUpperCase()}</h1>
            <p style="color: #E8DDD2; margin: 4px 0 0 0; font-size: 13px;">${settings.tagline}</p>
          </div>

          <!-- Body -->
          <div style="padding: 32px 28px;">
            <div style="display: inline-block; padding: 4px 12px; background: #F1E7DD; color: #4A2C17; font-size: 12px; font-weight: 600; border-radius: 9999px; margin-bottom: 16px;">
              Awaiting WhatsApp Confirmation
            </div>
            
            <h2 style="margin: 0 0 12px 0; font-size: 20px; color: #2B1A10;">Thank you for your order, ${data.customerName}!</h2>
            <p style="margin: 0 0 24px 0; font-size: 14px; color: #655142; line-height: 1.5;">
              We have received your order <strong>#${data.orderNumber}</strong> placed on ${formatDate(data.createdAt)}. Our customer care team is reviewing your order details.
            </p>

            <!-- Order Table -->
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">
              <thead>
                <tr style="border-bottom: 2px solid #E8DDD2; text-align: left; font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em; color: #7A6657;">
                  <th style="padding-bottom: 8px;">Item</th>
                  <th style="padding-bottom: 8px; text-align: center;">Qty</th>
                  <th style="padding-bottom: 8px; text-align: right;">Total</th>
                </tr>
              </thead>
              <tbody>
                ${itemsHtml}
              </tbody>
            </table>

            <!-- Financial Totals -->
            <div style="border-top: 2px solid #F1E7DD; padding-top: 16px; margin-bottom: 24px;">
              <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 14px; color: #655142;">
                <span>Subtotal:</span>
                <span style="font-weight: 500; color: #2B1A10;">${formatNaira(data.subtotal)}</span>
              </div>
              <div style="display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 14px; color: #655142;">
                <span>Delivery (${data.state}):</span>
                <span style="font-weight: 500; color: #2B1A10;">${data.deliveryFee === 0 ? "FREE" : formatNaira(data.deliveryFee)}</span>
              </div>
              <div style="display: flex; justify-content: space-between; padding-top: 10px; border-top: 1px solid #E8DDD2; font-size: 17px; font-weight: 700; color: #2B1A10;">
                <span>Total Amount:</span>
                <span style="color: #6B4226;">${formatNaira(data.totalAmount)}</span>
              </div>
            </div>

            <!-- Payment Instructions (Bank Transfer) -->
            <div style="background-color: #F1E7DD; border: 1px solid #E8DDD2; border-radius: 6px; padding: 18px; margin-bottom: 24px;">
              <h3 style="margin: 0 0 10px 0; font-size: 14px; color: #4A2C17; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 700;">
                Bank Transfer Payment Instructions
              </h3>
              <p style="margin: 0 0 12px 0; font-size: 13px; color: #4A2C17; line-height: 1.4;">
                ${settings.paymentNote}
              </p>
              <div style="background: #ffffff; border-radius: 4px; padding: 12px; font-size: 13px; color: #2B1A10;">
                <p style="margin: 0 0 4px 0;"><strong>Bank:</strong> ${settings.bankName}</p>
                <p style="margin: 0 0 4px 0;"><strong>Account Number:</strong> <span style="font-family: monospace; font-weight: bold; font-size: 15px;">${settings.accountNumber}</span></p>
                <p style="margin: 0;"><strong>Account Name:</strong> ${settings.accountName}</p>
              </div>
            </div>

            <!-- Shipping Info -->
            <div style="background-color: #FFFDFA; border-radius: 6px; padding: 16px; margin-bottom: 24px;">
              <h3 style="margin: 0 0 8px 0; font-size: 14px; color: #2B1A10; text-transform: uppercase; letter-spacing: 0.05em;">Delivery Destination</h3>
              <p style="margin: 0; font-size: 14px; color: #655142; line-height: 1.4;">
                ${data.address}<br/>
                ${data.city}, ${data.state}, Nigeria<br/>
                <strong>Phone:</strong> ${data.customerPhone}
              </p>
            </div>

            <!-- WhatsApp Direct Button -->
            <div style="text-align: center; margin-top: 24px;">
              <a href="${whatsappUrl}" 
                 style="display: inline-block; background: #6B4226; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: 600; font-size: 14px;">
                Chat with Us on WhatsApp
              </a>
            </div>
          </div>

          <!-- Footer -->
          <div style="background-color: #F1E7DD; padding: 16px 28px; text-align: center; font-size: 12px; color: #7A6657;">
            <p style="margin: 0 0 4px 0;">Questions? Reply to this email or reach us at <a href="mailto:${settings.supportEmail}" style="color: #655142;">${settings.supportEmail}</a></p>
            <p style="margin: 0;">&copy; ${new Date().getFullYear()} ${settings.brandName}. All rights reserved.</p>
          </div>
        </div>
      </body>
    </html>
  `;

  if (!resend) {
    console.log(`[Resend Simulated Email to ${data.customerEmail}] Order #${data.orderNumber} Total: ${formatNaira(data.totalAmount)}`);
    return { success: true, id: `simulated-${Date.now()}` };
  }

  try {
    const response = await resend.emails.send({
      from: `${settings.brandName} <${fromEmail}>`,
      to: [data.customerEmail],
      subject: `Order #${data.orderNumber} - ${settings.brandName}`,
      html: emailHtml,
    });
    return { success: true, id: response.data?.id };
  } catch (error) {
    console.error("Failed to send Resend email:", error);
    return { success: false, error: error instanceof Error ? error.message : "Unknown email error" };
  }
}
