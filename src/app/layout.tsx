import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { BRAND_CONFIG } from "@/config/brand";
import { CartProvider } from "@/store/use-cart";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { getSiteSettings } from "@/lib/settings";
import { getCMS, DEFAULT_BRAND } from "@/lib/cms";
import prisma from "@/lib/prisma";
import { ensureDatabaseReady } from "@/lib/db-bootstrap";

export const dynamic = "force-dynamic";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#2B1A10",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  metadataBase: new URL("https://mdstore.ng"),
  title: {
    default: BRAND_CONFIG.seo.defaultTitle,
    template: BRAND_CONFIG.seo.titleTemplate,
  },
  description: BRAND_CONFIG.description,
  keywords: [
    "perfumes Nigeria",
    "luxury fragrances Lagos",
    "extrait de parfum Nigeria",
    "oud perfumes",
    "long lasting perfumes",
    "MD Fragrances",
    "MD Store",
  ],
  authors: [{ name: BRAND_CONFIG.name }],
  openGraph: {
    type: "website",
    locale: "en_NG",
    url: "https://mdstore.ng",
    siteName: BRAND_CONFIG.name,
    title: BRAND_CONFIG.seo.defaultTitle,
    description: BRAND_CONFIG.description,
    images: [
      {
        url: BRAND_CONFIG.seo.openGraphImage,
        width: 1200,
        height: 630,
        alt: BRAND_CONFIG.name,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: BRAND_CONFIG.seo.defaultTitle,
    description: BRAND_CONFIG.description,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (process.env.NODE_ENV === "production") {
    try {
      await prisma.$queryRaw`SELECT 1`;
      await ensureDatabaseReady();
    } catch (err) {
      console.error("[RootLayout] Database check/bootstrap failed:", err);
      return (
        <html lang="en"><body className="min-h-screen bg-stone-100 text-stone-900">
          <main className="max-w-2xl mx-auto px-6 py-24">
            <h1 className="text-2xl font-bold">Store database unavailable</h1>
            <p className="mt-3">The production site cannot load current content because PostgreSQL is unreachable.</p>
            <p className="mt-2 text-sm text-stone-600">Start the configured PostgreSQL service and verify DATABASE_URL, then reload this page.</p>
          </main>
        </body></html>
      );
    }
  } else {
    try {
      await ensureDatabaseReady();
    } catch {
      // Dev fallback
    }
  }
  const [settings, brand] = await Promise.all([getSiteSettings(), getCMS("cms_brand", DEFAULT_BRAND)]);
  const effectiveBrandName = brand?.name || settings.brandName;

  return (
    <html lang="en" className={`${inter.variable} ${jakarta.variable}`} style={{"--brand-accent":brand.accent,"--font-selected":brand.font==="Inter"?"var(--font-inter)":"var(--font-jakarta)"} as React.CSSProperties}>
      <head>
        {brand.favicon&&<link rel="icon" href={brand.favicon}/>}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "OnlineStore",
              name: effectiveBrandName,
              description: settings.tagline || BRAND_CONFIG.description,
              url: process.env.NEXT_PUBLIC_SITE_URL || "https://mdstore.ng",
              telephone: settings.supportPhone,
              email: settings.supportEmail,
              address: {
                "@type": "PostalAddress",
                addressLocality: settings.address,
                addressCountry: "NG",
              },
              currenciesAccepted: "NGN",
              paymentAccepted: "Bank Transfer, WhatsApp",
              priceRange: "₦₦",
            }),
          }}
        />
      </head>
      <body className="min-h-screen flex flex-col text-surface-text selection:bg-brand-100 selection:text-brand-900">
        <CartProvider>
          {children}
          <CartDrawer />
        </CartProvider>
      </body>
    </html>
  );
}
