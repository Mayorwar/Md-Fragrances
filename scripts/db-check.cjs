const fs = require("node:fs");
const { PrismaClient } = require("@prisma/client");

for (const line of fs.readFileSync(".env", "utf8").split(/\r?\n/)) {
  const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/.exec(line);
  if (match && !process.env[match[1]]) {
    process.env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, "$2");
  }
}

const prisma = new PrismaClient();

async function main() {
  const [categories, products, deliveryFees, siteSettings, siteSetting, adminUsers, orders] = await Promise.all([
    prisma.category.count(),
    prisma.product.count(),
    prisma.deliveryFee.count(),
    prisma.siteSettings.count(),
    prisma.siteSetting.count(),
    prisma.adminUser.count(),
    prisma.order.count(),
  ]);
  console.log("DB_STATUS: CONNECTED");
  console.log("Categories count:", categories);
  console.log("Products count:", products);
  console.log("DeliveryFees count:", deliveryFees);
  console.log("SiteSettings count:", siteSettings);
  console.log("SiteSetting (legacy/CMS) count:", siteSetting);
  console.log("AdminUser count:", adminUsers);
  console.log("Orders count:", orders);
}

main()
  .catch(err => {
    console.error("DB_ERROR:", err.message);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
