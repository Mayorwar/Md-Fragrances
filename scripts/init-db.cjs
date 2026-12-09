/* eslint-disable no-console */
const fs = require("node:fs");
const path = require("node:path");
const { PrismaClient } = require("@prisma/client");

function normalizeDatabaseUrl(rawUrl) {
  if (!rawUrl) return undefined;
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    const isSupabase =
      host.includes("supabase.co") || host.includes("supabase.com");
    const isTransactionPooler =
      parsed.port === "6543" ||
      (host.includes("pooler.supabase.com") && parsed.port !== "5432");

    if (isTransactionPooler && !parsed.searchParams.has("pgbouncer")) {
      parsed.searchParams.set("pgbouncer", "true");
    }
    if (isSupabase && !parsed.searchParams.has("sslmode")) {
      parsed.searchParams.set("sslmode", "require");
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

async function main() {
  const rawUrl = process.env.DATABASE_URL;
  if (!rawUrl) {
    console.log("[init-db] DATABASE_URL not set; skipping build-time schema bootstrap.");
    return;
  }

  const schemaData = JSON.parse(
    fs.readFileSync(
      path.join(__dirname, "..", "src", "lib", "db-schema-data.json"),
      "utf8"
    )
  );

  const datasourceUrl = normalizeDatabaseUrl(rawUrl);
  const prisma = new PrismaClient({ datasourceUrl });

  try {
    await prisma.$queryRawUnsafe("SELECT 1");

    const requiredTables = [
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

    const checkRows = await prisma.$queryRawUnsafe(
      `SELECT COUNT(*)::int AS existing_count
       FROM information_schema.tables
       WHERE table_schema = current_schema()
         AND table_name IN (${requiredTables.map((t) => `'${t}'`).join(", ")})`
    );
    const existingCount = checkRows[0]?.existing_count ?? 0;

    if (existingCount < requiredTables.length) {
      console.log(
        `[init-db] Found ${existingCount}/${requiredTables.length} tables. Creating missing schema objects...`
      );
      for (const stmt of schemaData.ddlStatements) {
        await prisma.$executeRawUnsafe(stmt);
      }
      console.log("[init-db] Schema creation complete.");
    } else {
      console.log("[init-db] All database tables already exist.");
    }

    const [catCount, feeCount, settingsCount, cmsCount, productCount] =
      await Promise.all([
        prisma.category.count(),
        prisma.deliveryFee.count(),
        prisma.siteSettings.count(),
        prisma.siteSetting.count(),
        prisma.product.count(),
      ]);

    if (catCount === 0) {
      await prisma.category.upsert({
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
      console.log("[init-db] Seeded Perfumes category.");
    }

    if (feeCount === 0) {
      await prisma.deliveryFee.createMany({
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
      console.log(`[init-db] Seeded ${schemaData.deliveryFees.length} delivery fees.`);
    }

    if (settingsCount === 0) {
      await prisma.siteSettings.upsert({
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
      console.log("[init-db] Seeded SiteSettings.");
    }

    if (cmsCount === 0) {
      for (const [key, value] of Object.entries(schemaData.cmsSettings)) {
        await prisma.siteSetting.upsert({
          where: { key },
          update: {},
          create: {
            id: `setting_${key}`,
            key,
            value,
          },
        });
      }
      console.log("[init-db] Seeded CMS SiteSetting defaults.");
    }

    if (productCount === 0) {
      const perfumeCat = await prisma.category.findFirst({
        where: { slug: "perfumes" },
        select: { id: true },
      });
      const categoryId = perfumeCat ? perfumeCat.id : "cat_perfumes";
      for (const p of schemaData.defaultProducts) {
        await prisma.product.upsert({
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
      console.log(`[init-db] Seeded ${schemaData.defaultProducts.length} default products.`);
    }
  } catch (err) {
    const msg =
      err && err.message
        ? err.message
            .split("\n")
            .map((l) => l.trim())
            .filter(Boolean)
            .slice(0, 3)
            .join(" | ")
        : "unknown error";
    console.warn(
      "[init-db] Build-time DB bootstrap skipped due to error (will auto-run at runtime):",
      msg
    );
  } finally {
    await prisma.$disconnect();
  }
}

main();
