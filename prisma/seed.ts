import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { SEED_CATEGORIES, SEED_PRODUCTS, SEED_HERO_SETTINGS } from "../src/lib/seed-data";
import { NIGERIAN_STATES_DEFAULT } from "../src/config/states";
import { DEFAULT_BRAND, DEFAULT_NAV, DEFAULT_PAGES, DEFAULT_SECTIONS } from "../src/lib/cms";

const prisma = new PrismaClient();

async function main() {
  console.log("Starting MD Store database seed...");

  // 1. Seed Admin User
  const adminEmail = process.env.ADMIN_EMAIL || "mayorsdeck83@gmail.com";
  const adminPassword = process.env.ADMIN_PASSWORD || "AdminMDStore2026!";
  const passwordHash = await bcrypt.hash(adminPassword, 10);

  const admin = await prisma.adminUser.upsert({
    where: { email: adminEmail },
    update: { passwordHash },
    create: {
      email: adminEmail,
      passwordHash,
      name: "MD Store Master Admin",
      role: "superadmin",
    },
  });
  console.log(`✓ Admin user seeded: ${admin.email}`);

  // 2. Seed Categories
  for (const cat of SEED_CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {
        name: cat.name,
        description: cat.description,
        imageUrl: cat.imageUrl,
        status: cat.status,
        displayOrder: cat.displayOrder,
      },
      create: {
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        imageUrl: cat.imageUrl,
        status: cat.status,
        displayOrder: cat.displayOrder,
      },
    });
  }
  console.log(`✓ Seeded ${SEED_CATEGORIES.length} universal categories`);

  // 3. Seed Products, Images, and Variants
  for (const prod of SEED_PRODUCTS) {
    const category = await prisma.category.findUnique({
      where: { slug: prod.categorySlug },
    });

    if (!category) continue;

    const createdProduct = await prisma.product.upsert({
      where: { slug: prod.slug },
      update: {
        name: prod.name,
        description: prod.description,
        categoryId: category.id,
        basePrice: prod.basePrice,
        compareAtPrice: prod.compareAtPrice ?? null,
        totalStock: prod.totalStock,
        isActive: prod.isActive,
        isFeatured: prod.isFeatured,
        isNew: prod.isNew,
        attributes: prod.attributes,
      },
      create: {
        id: prod.id,
        name: prod.name,
        slug: prod.slug,
        description: prod.description,
        categoryId: category.id,
        basePrice: prod.basePrice,
        compareAtPrice: prod.compareAtPrice ?? null,
        totalStock: prod.totalStock,
        isActive: prod.isActive,
        isFeatured: prod.isFeatured,
        isNew: prod.isNew,
        attributes: prod.attributes,
      },
    });

    // Seed Images
    for (let i = 0; i < prod.images.length; i++) {
      const img = prod.images[i];
      await prisma.productImage.create({
        data: {
          productId: createdProduct.id,
          url: img.url,
          altText: img.altText,
          displayOrder: i,
        },
      });
    }

    // Seed Variants
    for (const v of prod.variants) {
      await prisma.productVariant.upsert({
        where: { id: v.id },
        update: {
          name: v.name,
          value: v.value,
          price: v.price,
          stock: v.stock,
          sku: v.sku,
        },
        create: {
          id: v.id,
          productId: createdProduct.id,
          name: v.name,
          value: v.value,
          price: v.price,
          stock: v.stock,
          sku: v.sku,
        },
      });
    }
  }
  console.log(`✓ Seeded ${SEED_PRODUCTS.length} signature perfume products with variants`);

  // 4. Seed Delivery Fees for all 36 States + FCT
  for (const s of NIGERIAN_STATES_DEFAULT) {
    await prisma.deliveryFee.upsert({
      where: { state: s.state },
      update: {
        zone: s.zone,
        fee: s.fee,
        estimatedDays: s.estimatedDays,
      },
      create: {
        state: s.state,
        zone: s.zone,
        fee: s.fee,
        estimatedDays: s.estimatedDays,
      },
    });
  }
  console.log(`✓ Seeded delivery fee matrix for all 36 States + FCT`);

  // 5. Seed Site Setting
  await prisma.siteSetting.upsert({
    where: { key: "hero_banner" },
    update: { value: SEED_HERO_SETTINGS },
    create: {
      key: "hero_banner",
      value: SEED_HERO_SETTINGS,
    },
  });
  console.log(`✓ Seeded site hero settings`);

  // 6. Seed Central SiteSettings
  await prisma.siteSettings.upsert({
    where: { id: "default" },
    update: {
      supportPhone: "+234 913 866 7359",
      whatsappNumber: "2349138667359",
      supportEmail: "mayorsdeck83@gmail.com",
    },
    create: {
      id: "default",
      brandName: "MD Store",
      tagline: "Timeless Essentials. Effortless Style.",
      supportPhone: "+234 913 866 7359",
      whatsappNumber: "2349138667359",
      supportEmail: "mayorsdeck83@gmail.com",
      address: "Lagos, Nigeria",
      businessHours: "Monday – Saturday: 9:00 AM – 6:00 PM WAT",
      instagram: "https://instagram.com/mdstore_ng",
      twitter: "https://twitter.com/mdstore_ng",
      tiktok: "https://tiktok.com/@mdstore_ng",
      freeDeliveryThreshold: 100000,
      enableFreeDelivery: false,
      enablePickup: false,
      pickupAddress: "MD Store Hub, 12 Victoria Island, Lagos, Nigeria",
      pickupFee: 0,
      bankName: "Guaranty Trust Bank (GTBank)",
      accountNumber: "0123456789",
      accountName: "MD Store Nigeria Ltd",
      paymentNote: "Pay by bank transfer after we confirm your order and delivery fee on WhatsApp.",
    },
  });
  console.log(`✓ Seeded central site settings with email mayorsdeck83@gmail.com and WhatsApp 2349138667359`);

  for (const [key, value] of [["cms_homepage", DEFAULT_SECTIONS], ["cms_navigation", DEFAULT_NAV], ["cms_brand", DEFAULT_BRAND], ["cms_pages", DEFAULT_PAGES]] as const) {
    if (key === "cms_brand") {
      const existing = await prisma.siteSetting.findUnique({ where: { key } });
      const merged = { ...DEFAULT_BRAND, ...(existing?.value as object ?? {}), accent: DEFAULT_BRAND.accent };
      await prisma.siteSetting.upsert({ where: { key }, update: { value: merged }, create: { key, value: merged } });
    } else {
      await prisma.siteSetting.upsert({ where: { key }, update: {}, create: { key, value: value as any } });
    }
  }
  console.log("Seeded CMS homepage, navigation, brand, and page content.");
  console.log("Database seed completed successfully.");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
