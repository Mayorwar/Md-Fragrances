const fs = require("node:fs");
const { PrismaClient } = require("@prisma/client");
for (const line of fs.readFileSync(".env", "utf8").split(/\r?\n/)) {
  const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/.exec(line);
  if (match && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, "$2");
}
const prisma = new PrismaClient();
(async () => {
  const action = process.argv[2];
  if (action === "create") {
    const category = await prisma.category.findFirst({ where: { status: "ACTIVE" } });
    if (!category) throw new Error("No active category exists for the Lighthouse fixture.");
    await prisma.product.create({ data: {
      name: "Lighthouse Test Product", slug: "lighthouse-test-product", description: "Temporary Lighthouse measurement fixture.", categoryId: category.id,
      basePrice: 2500, totalStock: 5, isActive: true, isFeatured: false, isNew: false, attributes: {},
      variants: { create: { name: "Size", value: "50ml", price: 2500, stock: 5 } },
    } });
    console.log("Temporary product created.");
  } else if (action === "delete") {
    const product = await prisma.product.findUnique({ where: { slug: "lighthouse-test-product" } });
    if (product) await prisma.product.delete({ where: { id: product.id } });
    console.log("Temporary product removed.");
  } else throw new Error("Use create or delete.");
})().catch((error) => { console.error(error.message); process.exitCode = 1; }).finally(() => prisma.$disconnect());
