import type { PrismaClient } from "@prisma/client";
import prisma from "@/lib/prisma";
import schemaData from "@/lib/db-schema-data.json";

declare global {
  // eslint-disable-next-line no-var
  var __mdDbBootstrapPromise: Promise<void> | undefined;
}

const REQUIRED_TABLES = [
  "Category",
  "Product",
  "ProductImage",
  "ProductVariant",
  "DeliveryFee",
  "Order",
  "OrderItem",
  "SiteSetting",
  "SiteSettings",
  "AdminUser",
];

async function checkAllTablesExist(client: PrismaClient): Promise<boolean> {
  const rows = await client.$queryRawUnsafe<Array<{ existing_count: number }>>(
    `SELECT COUNT(*)::int AS existing_count
     FROM information_schema.tables
     WHERE table_schema = current_schema()
       AND table_name IN (${REQUIRED_TABLES.map((t) => `'${t}'`).join(", ")})`
  );
  return (rows[0]?.existing_count ?? 0) === REQUIRED_TABLES.length;
}

async function runBootstrap(client: PrismaClient): Promise<void> {
  const allTablesExist = await checkAllTablesExist(client);

  if (!allTablesExist) {
    for (const stmt of schemaData.ddlStatements) {
      await client.$executeRawUnsafe(stmt);
    }
  }

  // Ensure core seed data exists without ever overwriting existing customizations
  const [catCount, feeCount, settingsCount, cmsCount, productCount] = await Promise.all([
    client.category.count(),
    client.deliveryFee.count(),
    client.siteSettings.count(),
    client.siteSetting.count(),
    client.product.count(),
  ]);

  if (catCount === 0) {
    await client.category.upsert({
      where: { slug: "perfumes" },
      update: {},
      create: {
        id: "cat_perfumes",
        name: "Perfumes",
        slug: "perfumes",
        description:
          "Signature fragrances, concentrated extraits, and long-lasting eau de parfums crafted for presence and elegance.",
        imageUrl: "",
        status: "ACTIVE",
        displayOrder: 1,
      },
    });
  }

  if (feeCount === 0) {
    await client.deliveryFee.createMany({
      data: schemaData.deliveryFees.map((f) => ({
        id: f.id,
        state: f.state,
        zone: f.zone,
        fee: f.fee,
        estimatedDays: f.estimatedDays,
        isActive: true,
      })),
      skipDuplicates: true,
    });
  }

  if (settingsCount === 0) {
    await client.siteSettings.upsert({
      where: { id: "default" },
      update: {},
      create: {
        id: "default",
        brandName: "MD Fragrances",
        tagline: "Signature Scents. Crafted to Linger.",
        supportPhone: "+234 913 866 7359",
        whatsappNumber: "2349138667359",
        generalWhatsAppMessage:
          "Hello {brand}, I would like to place an order. Please help me.",
        productWhatsAppTemplate:
          "Hello {brand}, I would like to order: {product}, {variant}, quantity {quantity}, price ₦{price}. Link: {link}",
        supportEmail: "mayorsdeck83@gmail.com",
        address: "Abuja, Nigeria",
        businessHours: "Monday – Saturday: 9:00 AM – 6:00 PM WAT",
        instagram: "https://instagram.com/mdstore_ng",
        twitter: "https://twitter.com/mdstore_ng",
        tiktok: "https://tiktok.com/@mdstore_ng",
        freeDeliveryThreshold: 100000,
        enableFreeDelivery: false,
        enablePickup: false,
        pickupAddress: "MD Fragrances Hub, Lagos, Nigeria",
        pickupFee: 0,
        bankName: "Guaranty Trust Bank (GTBank)",
        accountNumber: "0123456789",
        accountName: "MD Store Nigeria Ltd",
        paymentNote:
          "Pay by bank transfer after we confirm your order and delivery fee on WhatsApp.",
      },
    });
  }

  if (cmsCount === 0) {
    const entries = Object.entries(schemaData.cmsSettings);
    for (const [key, value] of entries) {
      await client.siteSetting.upsert({
        where: { key },
        update: {},
        create: {
          id: `setting_${key}`,
          key,
          value: value as any,
        },
      });
    }
  }

  if (productCount === 0) {
    const perfumeCat = await client.category.findFirst({
      where: { slug: "perfumes" },
      select: { id: true },
    });
    const categoryId = perfumeCat?.id ?? "cat_perfumes";

    for (const p of schemaData.defaultProducts) {
      await client.product.upsert({
        where: { slug: p.slug },
        update: {},
        create: {
          id: p.id,
          name: p.name,
          slug: p.slug,
          description: p.description,
          categoryId,
          basePrice: p.basePrice,
          totalStock: p.totalStock,
          isActive: p.isActive,
          isFeatured: p.isFeatured,
          isNew: p.isNew,
          attributes: {},
          images: {
            create: {
              url: p.imageUrl,
              posterUrl: p.imageUrl,
              thumbnailUrl: p.thumbnailUrl,
              altText: p.name,
              displayOrder: 0,
            },
          },
        },
      });
    }
  }
}

/**
 * Ensures all Prisma tables and essential seed rows exist in PostgreSQL.
 * Safe to call repeatedly; memoized per server process.
 */
export function ensureDatabaseReady(client: PrismaClient = prisma): Promise<void> {
  if (!globalThis.__mdDbBootstrapPromise) {
    globalThis.__mdDbBootstrapPromise = runBootstrap(client).catch((err) => {
      globalThis.__mdDbBootstrapPromise = undefined;
      throw err;
    });
  }
  return globalThis.__mdDbBootstrapPromise;
}
