import crypto from "crypto";

const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY || "";
const PAYSTACK_BASE_URL = "https://api.paystack.co";

export interface InitializePaystackOptions {
  email: string;
  amountInNaira: number;
  reference: string;
  callbackUrl: string;
  metadata?: Record<string, unknown>;
}

export interface PaystackInitResponse {
  status: boolean;
  message: string;
  data?: {
    authorization_url: string;
    access_code: string;
    reference: string;
  };
}

export interface PaystackVerifyResponse {
  status: boolean;
  message: string;
  data?: {
    id: number;
    status: string; // "success", "failed", "abandoned"
    reference: string;
    amount: number; // in kobo
    currency: string;
    channel: string;
    paid_at: string;
    customer: {
      email: string;
      customer_code: string;
    };
    metadata?: Record<string, unknown>;
  };
}

/**
 * Initializes a transaction with Paystack
 * Amount must be sent in KOBO (Naira * 100)
 */
export async function initializePaystackPayment(
  options: InitializePaystackOptions
): Promise<PaystackInitResponse> {
  if (!PAYSTACK_SECRET_KEY) {
    console.warn("PAYSTACK_SECRET_KEY is not defined in environment variables. Simulating checkout URL for development.");
    return {
      status: true,
      message: "Authorization URL created (development simulation)",
      data: {
        authorization_url: `/checkout/verify?reference=${options.reference}&simulated=true`,
        access_code: `mock_code_${options.reference}`,
        reference: options.reference,
      },
    };
  }

  const koboAmount = Math.round(options.amountInNaira * 100);

  const response = await fetch(`${PAYSTACK_BASE_URL}/transaction/initialize`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email: options.email,
      amount: koboAmount,
      reference: options.reference,
      callback_url: options.callbackUrl,
      metadata: options.metadata || {},
    }),
  });

  const data = await response.json();
  return data;
}

/**
 * Server-side verification of payment via Paystack API
 */
export async function verifyPaystackPayment(reference: string): Promise<PaystackVerifyResponse> {
  if (!PAYSTACK_SECRET_KEY) {
    // If running in development without live keys, simulate verification
    return {
      status: true,
      message: "Verification successful (development simulation)",
      data: {
        id: Date.now(),
        status: "success",
        reference,
        amount: 5000000,
        currency: "NGN",
        channel: "card",
        paid_at: new Date().toISOString(),
        customer: {
          email: "customer@example.com",
          customer_code: "CUS_mock",
        },
      },
    };
  }

  const response = await fetch(`${PAYSTACK_BASE_URL}/transaction/verify/${reference}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
  });

  const data = await response.json();
  return data;
}

/**
 * Validates the Paystack Webhook HMAC SHA512 signature
 */
export function verifyPaystackWebhookSignature(
  rawBody: string,
  signatureHeader: string | null
): boolean {
  if (!PAYSTACK_SECRET_KEY || !signatureHeader) {
    return false;
  }

  const hash = crypto
    .createHmac("sha512", PAYSTACK_SECRET_KEY)
    .update(rawBody)
    .digest("hex");

  return hash === signatureHeader;
}
