/**
 * Payment Configuration & Feature Flags
 * Controls whether Paystack inline/card checkout is enabled or if orders are WhatsApp-only.
 */

export const isPaystackEnabled = (): boolean => {
  return (
    process.env.NEXT_PUBLIC_PAYSTACK_ENABLED === "true" ||
    process.env.PAYSTACK_ENABLED === "true"
  );
};

export const PAYMENT_CONFIG = {
  paystackEnabled: isPaystackEnabled(),
} as const;
