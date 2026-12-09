const fs = require("node:fs/promises");
const path = require("node:path");
const { PrismaClient } = require("@prisma/client");

const base = "http://localhost:3000";
const prisma = new PrismaClient();

const preserved = {
  videoUrl: "/media/uploads/53fa6bc6-e9a8-46c1-82fc-8321f97115a9.webm",
  posterUrl: "/media/uploads/1f2f32cf-5535-460a-9f67-aff9c6646566.webp",
  thumbnailUrl: "/media/uploads/34341846-0a99-464b-83f8-a96339e38c2a-thumb.webp",
  uploadedUrls: [
    "/media/uploads/ccf767f3-668d-4aeb-8ada-7e97adbd5ecf.webp",
    "/media/uploads/37ce7c0d-f3b3-4dbf-98ba-ee4ba3c466ab.webp",
    "/media/uploads/9a75c563-c615-4f0f-96a9-0d5ac7bf216d.webp",
  ],
  uploadedTestFiles: [
    "ccf767f3-668d-4aeb-8ada-7e97adbd5ecf.webp",
    "4f150ff6-2014-4fe1-a729-4350f836c4a9-thumb.webp",
    "37ce7c0d-f3b3-4dbf-98ba-ee4ba3c466ab.webp",
    "fb77b425-d5b3-4240-b364-63ece548ee1a-thumb.webp",
    "9a75c563-c615-4f0f-96a9-0d5ac7bf216d.webp",
    "3a714e32-3dda-427d-be4e-1e1d5f7949f5-thumb.webp",
    "53fa6bc6-e9a8-46c1-82fc-8321f97115a9.webm",
    "1f2f32cf-5535-460a-9f67-aff9c6646566.webp",
    "34341846-0a99-464b-83f8-a96339e38c2a-thumb.webp",
  ],
};

async function checkMedia() {
  console.log("Checking preserved media surviving on server...");
  const checks = [
    { url: preserved.videoUrl, mime: "video/webm" },
    { url: preserved.posterUrl, mime: "image/webp" },
    { url: preserved.thumbnailUrl, mime: "image/webp" },
    { url: preserved.uploadedUrls[0], mime: "image/webp" },
    { url: preserved.uploadedUrls[1], mime: "image/webp" },
    { url: preserved.uploadedUrls[2], mime: "image/webp" },
  ];

  for (const c of checks) {
    const res = await fetch(`${base}${c.url}`, { headers: { range: "bytes=0-9" } });
    const ok = res.status === 206 && res.headers.get("content-type") === c.mime && res.headers.get("accept-ranges") === "bytes";
    console.log(`Media check: ${c.url} -> HTTP ${res.status}, ${res.headers.get("content-type")} (PASS: ${ok})`);
    if (!ok) throw new Error(`Media check failed for ${c.url}`);
  }
}

async function checkDeliveryFees() {
  console.log("Checking delivery fee updates on Delivery & Returns, Cart API, and Checkout...");
  // Read current Lagos fee
  const lagosBefore = await prisma.deliveryFee.findUnique({ where: { state: "Lagos" } });
  if (!lagosBefore) throw new Error("No Lagos delivery fee record found.");

  const testFee = lagosBefore.fee === 3200 ? 3300 : 3200;

  try {
    // 1. Update in DB / via Admin API
    await prisma.deliveryFee.update({
      where: { state: "Lagos" },
      data: { fee: testFee },
    });
    console.log(`Updated Lagos fee in DB to ₦${testFee}`);

    // 2. Public /delivery-returns
    const pageRes = await fetch(`${base}/delivery-returns`, { cache: "no-store" });
    const pageText = await pageRes.text();
    const formatted = new Intl.NumberFormat("en-NG").format(testFee);
    const pageHasFee = pageText.includes(formatted);
    console.log(`/delivery-returns renders ${formatted}: ${pageHasFee}`);
    if (!pageHasFee) throw new Error(`/delivery-returns did not show updated fee ${formatted}`);

    // 3. /api/delivery-fees (consumed by cart and checkout)
    const apiRes = await fetch(`${base}/api/delivery-fees`, { cache: "no-store" });
    const apiData = await apiRes.json();
    const lagosApi = apiData.fees.find((f) => f.state === "Lagos");
    console.log(`/api/delivery-fees Lagos fee: ${lagosApi?.fee} (Expected: ${testFee})`);
    if (lagosApi?.fee !== testFee) throw new Error(`API returned incorrect Lagos fee`);

    // 4. Test Checkout server-side calculation via /api/checkout
    // Clean up any stale test order/product first
    const staleProds = await prisma.product.findMany({ where: { slug: { startsWith: "fee-check-perfume" } }, select: { id: true } });
    if (staleProds.length) {
      const prodIds = staleProds.map(p => p.id);
      await prisma.orderItem.deleteMany({ where: { productId: { in: prodIds } } });
      await prisma.order.deleteMany({ where: { items: { none: {} } } });
      await prisma.productVariant.deleteMany({ where: { productId: { in: prodIds } } });
      await prisma.product.deleteMany({ where: { id: { in: prodIds } } });
    }
    const category = await prisma.category.findFirst({ where: { status: "ACTIVE" } });
    const testSlug = `fee-check-perfume-${Date.now()}`;
    const tempProd = await prisma.product.create({
      data: {
        name: "Fee Check Perfume",
        slug: testSlug,
        description: "Checking checkout fee recalculation",
        categoryId: category.id,
        basePrice: 10000,
        totalStock: 5,
        isActive: true,
        variants: { create: [{ name: "Standard", value: "Default", price: 10000, stock: 5 }] },
      },
      include: { variants: true },
    });

    const checkoutRes = await fetch(`${base}/api/checkout`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        customerName: "Delivery Test",
        customerPhone: "08012345678",
        address: "123 Marina",
        city: "Lagos",
        state: "Lagos",
        items: [{ productId: tempProd.id, variantId: tempProd.variants[0].id, quantity: 1 }],
      }),
    });
    const checkoutData = await checkoutRes.json();
    if (!checkoutData.success || !checkoutData.orderNumber) {
      throw new Error(`Checkout failed: ${JSON.stringify(checkoutData)}`);
    }

    const savedOrder = await prisma.order.findUnique({
      where: { orderNumber: checkoutData.orderNumber },
    });

    console.log(`/api/checkout order created: ${checkoutData.orderNumber}, deliveryFee: ${savedOrder?.deliveryFee}, total: ${savedOrder?.totalAmount}`);
    if (savedOrder?.deliveryFee !== testFee) {
      throw new Error(`Checkout server-side fee mismatch: got ${savedOrder?.deliveryFee}, expected ${testFee}`);
    }

    // Clean up temporary order and product
    if (savedOrder?.id) {
      await prisma.orderItem.deleteMany({ where: { orderId: savedOrder.id } });
      await prisma.order.delete({ where: { id: savedOrder.id } });
    }
    await prisma.productVariant.deleteMany({ where: { productId: tempProd.id } });
    await prisma.product.delete({ where: { id: tempProd.id } });
    console.log("Cleaned up checkout test order and temporary product.");
  } finally {
    // Restore Lagos fee
    await prisma.deliveryFee.update({
      where: { state: "Lagos" },
      data: { fee: lagosBefore.fee },
    });
    console.log(`Restored Lagos fee to ₦${lagosBefore.fee}`);
  }
}

async function cleanupMedia() {
  console.log("Cleaning up test media files...");
  for (const filename of [...preserved.uploadedTestFiles, "audit-video.webm", "audit-video-poster.webp"]) {
    await fs.rm(path.join(process.cwd(), "uploads", filename), { force: true }).catch(() => {});
  }
  console.log("Media cleanup complete.");
}

async function main() {
  const mode = process.argv[2];
  if (mode === "check-media") {
    await checkMedia();
  } else if (mode === "check-delivery") {
    await checkDeliveryFees();
  } else if (mode === "cleanup-media") {
    await cleanupMedia();
  } else {
    await checkMedia();
    await checkDeliveryFees();
    await cleanupMedia();
  }
}

main()
  .catch((err) => {
    console.error("Error in verify-step2-extra:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
