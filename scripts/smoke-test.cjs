const fs = require("node:fs");
const path = require("node:path");
const { PrismaClient } = require("@prisma/client");

const base = "http://localhost:3000";
const env = Object.fromEntries(
  fs.readFileSync(path.join(process.cwd(), ".env"), "utf8")
    .split(/\r?\n/)
    .flatMap((line) => {
      const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/.exec(line);
      return match ? [[match[1], match[2].replace(/^(['"])(.*)\1$/, "$2")]] : [];
    })
);

const prisma = new PrismaClient();

async function run() {
  console.log("=== STARTING SMOKE TEST ===");

  // 1. Create temporary product for testing /products/[slug]
  const category = await prisma.category.findFirst({ where: { status: "ACTIVE" } });
  if (!category) throw new Error("No active category found.");

  let tempProduct = await prisma.product.findUnique({ where: { slug: "smoke-test-product" } });
  if (!tempProduct) {
    tempProduct = await prisma.product.create({
      data: {
        name: "Smoke Test Perfume",
        slug: "smoke-test-product",
        description: "Smoke test description for product page verification.",
        categoryId: category.id,
        basePrice: 5000,
        totalStock: 10,
        isActive: true,
        isFeatured: true,
        isNew: true,
        attributes: { Volume: "100ml", Scent: "Woody" },
        variants: {
          create: [{ name: "Size", value: "100ml", price: 5000, stock: 10 }],
        },
      },
    });
    console.log("Created temporary product: smoke-test-product");
  }

  // 2. Admin login to get session cookie
  const loginRes = await fetch(`${base}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD }),
  });
  const loginData = await loginRes.json();
  if (!loginRes.ok || !loginData.success) {
    throw new Error(`Admin login failed: HTTP ${loginRes.status}`);
  }
  const cookie = (loginRes.headers.get("set-cookie") || "").split(";")[0];
  console.log("Admin authentication successful.");

  // 3. Smoke test public routes
  const publicRoutes = [
    { name: "Homepage", path: "/" },
    { name: "Shop", path: "/shop" },
    { name: "Product Page", path: "/products/smoke-test-product" },
    { name: "Cart", path: "/cart" },
    { name: "Checkout", path: "/checkout" },
    { name: "Admin Login Page", path: "/admin/login" },
  ];

  const results = [];

  for (const r of publicRoutes) {
    const res = await fetch(`${base}${r.path}`, { cache: "no-store" });
    const text = await res.text();
    const ok = res.status === 200 && text.length > 500;
    results.push({ route: r.name, path: r.path, status: res.status, ok, bytes: text.length });
    console.log(`${ok ? "PASS" : "FAIL"}: ${r.name} (${r.path}) -> HTTP ${res.status} [${text.length} bytes]`);
  }

  // 4. Smoke test admin editor pages (with cookie)
  const adminRoutes = [
    { name: "Admin Dashboard", path: "/admin" },
    { name: "Admin Homepage Editor", path: "/admin/homepage" },
    { name: "Admin Navigation Editor", path: "/admin/navigation" },
    { name: "Admin Brand Editor", path: "/admin/brand" },
    { name: "Admin Pages Editor", path: "/admin/pages" },
    { name: "Admin Categories", path: "/admin/categories" },
    { name: "Admin Products", path: "/admin/products" },
    { name: "Admin Delivery Fees", path: "/admin/delivery-fees" },
    { name: "Admin Settings", path: "/admin/settings" },
    { name: "Admin Orders", path: "/admin/orders" },
  ];

  for (const r of adminRoutes) {
    const res = await fetch(`${base}${r.path}`, {
      headers: { cookie },
      cache: "no-store",
    });
    const text = await res.text();
    const ok = res.status === 200 && text.length > 500;
    results.push({ route: r.name, path: r.path, status: res.status, ok, bytes: text.length });
    console.log(`${ok ? "PASS" : "FAIL"}: ${r.name} (${r.path}) -> HTTP ${res.status} [${text.length} bytes]`);
  }

  // Clean up temporary product
  await prisma.product.delete({ where: { id: tempProduct.id } });
  console.log("Cleaned up temporary product.");

  const allPassed = results.every((r) => r.ok);
  console.log(`\nSMOKE TEST SUMMARY: ${allPassed ? "ALL PASSED" : "FAILURES DETECTED"}`);
  console.log(JSON.stringify(results, null, 2));

  await prisma.$disconnect();
  if (!allPassed) process.exit(1);
}

run().catch(async (err) => {
  console.error("Smoke test error:", err);
  await prisma.$disconnect();
  process.exit(1);
});
