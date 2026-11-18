/**
 * Central Brand Configuration for MD Store
 * Change brand name, contact, currency, and social details here in one place.
 */

export const BRAND_CONFIG = {
  name: "MD Store",
  legalName: "MD Store Nigeria Ltd",
  shortName: "MD",
  tagline: "Timeless Essentials. Effortless Style.",
  description: "Curated collection of premium fragrances, fine accessories, and everyday luxury essentials tailored for modern Nigeria.",
  
  // Market & Currency
  market: "Nigeria",
  countryCode: "+234",
  currency: {
    code: "NGN",
    symbol: "₦",
    name: "Nigerian Naira",
  },

  // Contact & Socials (Fallback Defaults only — live values managed via getSiteSettings())
  contact: {
    phone: "+234 913 866 7359",
    phoneDisplay: "+234 913 866 7359",
    email: "mayorsdeck83@gmail.com",
    whatsappNumber: "2349138667359", // International format without + (e.g. 2348012345678)
    address: "Lagos, Nigeria",
    businessHours: "Monday – Saturday: 9:00 AM – 6:00 PM WAT",
  },

  // Bank Transfer Payment Instructions (Displayed on Confirmation Page & Receipts)
  // EDIT THESE PLACEHOLDER VALUES WITH YOUR REAL NIGERIAN BANK DETAILS:
  paymentInstructions: {
    bankName: "Guaranty Trust Bank (GTBank)", // EDIT: Your Nigerian Bank Name (e.g. GTBank, Zenith, Access, Kuda)
    accountNumber: "0123456789",              // EDIT: Your 10-Digit NUBAN Account Number
    accountName: "MD Store Nigeria Ltd",      // EDIT: Name Registered on the Bank Account
    note: "Pay by bank transfer after we confirm your order and delivery fee on WhatsApp.",
  },

  socials: {
    instagram: "https://instagram.com/mdstore_ng",
    twitter: "https://twitter.com/mdstore_ng",
    tiktok: "https://tiktok.com/@mdstore_ng",
  },

  // Operational details
  features: {
    freeShippingThreshold: 100000, // ₦100k
    returnWindowDays: 7,
    dispatchNotice: "Orders dispatched within 24–48 hours across Nigeria",
  },

  seo: {
    defaultTitle: "MD Store — Modern Lifestyle, Fragrances & Accessories",
    titleTemplate: "%s | MD Store",
    openGraphImage: "",
  },
} as const;

export type BrandConfig = typeof BRAND_CONFIG;
