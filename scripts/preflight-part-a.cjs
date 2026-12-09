const fs = require("node:fs");
const env = Object.fromEntries(fs.readFileSync(".env", "utf8").split(/\r?\n/).flatMap((line) => {
  const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  return match ? [[match[1], match[2].replace(/^['"]|['"]$/g, "")]] : [];
}));
Object.assign(process.env, env);
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const origin = "http://127.0.0.1:3000";

async function main() {
  const counts = await Promise.all([
    prisma.category.count(), prisma.product.count(), prisma.siteSetting.count(),
    prisma.deliveryFee.count(), prisma.adminUser.count(), prisma.order.count(),
  ]);
  const categories = await prisma.category.findMany({ select: { slug: true, status: true }, orderBy: { displayOrder: "asc" } });
  console.log(JSON.stringify({ database: "connected", counts: { categories: counts[0], products: counts[1], siteSettings: counts[2], deliveryFees: counts[3], admins: counts[4], orders: counts[5] }, categories }));

  const login = await fetch(`${origin}/api/auth/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD }) });
  const cookie = (login.headers.get("set-cookie") || "").split(";")[0];
  console.log(`ADMIN_LOGIN_STATUS=${login.status}`);
  if (!login.ok || !cookie) throw new Error("Admin login did not return a session cookie.");
  const catRes = await fetch(`${origin}/api/admin/categories`, { headers: { cookie } });
  console.log(`CATEGORY_ADMIN_GET_STATUS=${catRes.status}`);

  const form = new FormData();
  form.append("file", new Blob([Buffer.from("video-fixture")], { type: "video/mp4" }), "fixture.mp4");
  const upload = await fetch(`${origin}/api/upload`, { method: "POST", headers: { cookie }, body: form });
  console.log(`VIDEO_UPLOAD_PREFLIGHT=${upload.status} ${(await upload.text()).slice(0, 180)}`);

  const asset = await fetch(`${origin}/uploads/26e5c82c-b3b3-4114-9589-744a6e59b0e5.webp`);
  console.log(`POST_BUILD_UPLOAD_ASSET_STATUS=${asset.status} CONTENT_TYPE=${asset.headers.get("content-type")}`);
}

main().catch((error) => { console.error(`PREFLIGHT_FAILED=${error.message}`); process.exitCode = 1; }).finally(() => prisma.$disconnect());
