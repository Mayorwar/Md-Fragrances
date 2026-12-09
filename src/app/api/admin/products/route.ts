import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

const variantSchema = z.object({ id: z.string().optional(), name: z.string().trim().min(1, "Variant name is required.").max(80), value: z.string().trim().min(1, "Variant option is required.").max(80), price: z.coerce.number().finite().nonnegative("Variant price cannot be negative."), stock: z.coerce.number().int().nonnegative("Variant stock cannot be negative."), sku: z.string().max(100).nullable().optional().transform((v) => v ?? "") });
const productSchema = z.object({
  id: z.string().optional(), name: z.string().trim().min(1, "Product name is required.").max(160),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use a lowercase URL slug with hyphens."),
  description: z.string().max(10000).nullable().optional().transform((v) => v ?? ""), categorySlug: z.string().min(1, "Choose a category."),
  basePrice: z.coerce.number().finite().nonnegative("Price cannot be negative."), compareAtPrice: z.coerce.number().finite().nonnegative("Compare-at price cannot be negative.").nullable().optional(),
  totalStock: z.coerce.number().int().nonnegative("Stock cannot be negative."), isActive: z.boolean(), isFeatured: z.boolean(), isNew: z.boolean(),
  attributes: z.record(z.string().max(2000)).default({}).refine((record) => Object.keys(record).length <= 100, "Use at most 100 product detail rows."),
  seoTitle: z.string().max(200, "SEO title must be 200 characters or fewer.").optional().nullable(), seoDescription: z.string().max(500, "SEO description must be 500 characters or fewer.").optional().nullable(),
  images: z.array(z.object({ id: z.string().optional(), url: z.string().min(1, "Every product image needs a URL.").max(1000), altText: z.string().max(200).nullable().optional().transform((v) => v ?? ""), videoUrl: z.string().max(1000).optional().nullable(), posterUrl: z.string().max(1000).optional().nullable(), thumbnailUrl: z.string().max(1000).optional().nullable() })).max(30, "Use at most 30 product images."),
  variants: z.array(variantSchema).max(100, "Use at most 100 variants."),
});

function refresh(slugs: string[] = []) {
  ["/", "/shop", "/cart", "/checkout", "/sitemap.xml", ...slugs.map((slug) => `/products/${slug}`)].forEach((route) => revalidatePath(route));
  revalidatePath("/", "layout");
  revalidatePath("/shop/[slug]", "page");
  revalidatePath("/products/[slug]", "page");
}

export async function GET() {
  if (!await getAdminSession()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const products = await prisma.product.findMany({ include: { category: true, images: { orderBy: { displayOrder: "asc" } }, variants: { orderBy: { createdAt: "asc" } } }, orderBy: { createdAt: "desc" } });
    return NextResponse.json({ products }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Product list failed:", error);
    return NextResponse.json({ error: "Could not load products from PostgreSQL." }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  if (!await getAdminSession()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = productSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    const fieldErrors = parsed.error.flatten().fieldErrors;
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Check the product fields.", fieldErrors }, { status: 400 });
  }
  const data = parsed.data;
  try {
    const category = await prisma.category.findUnique({ where: { slug: data.categorySlug } });
    if (!category) return NextResponse.json({ error: "Choose an existing category." }, { status: 400, headers: { "Cache-Control": "no-store" } });
    const product = await prisma.$transaction(async (tx) => {
      const core = {
        name: data.name, slug: data.slug, description: data.description, categoryId: category.id,
        basePrice: data.basePrice, compareAtPrice: data.compareAtPrice ?? null, totalStock: data.totalStock,
        isActive: data.isActive, isFeatured: data.isFeatured, isNew: data.isNew, attributes: data.attributes,
        seoTitle: data.seoTitle || null, seoDescription: data.seoDescription || null,
      };
      const saved = data.id ? await tx.product.update({ where: { id: data.id }, data: core }) : await tx.product.create({ data: core });
      const previousImages = await tx.productImage.findMany({ where: { productId: saved.id } });
      const retainedIds = new Set(data.images.flatMap((image) => image.id ? [image.id] : []));
      await tx.productImage.deleteMany({ where: { productId: saved.id, ...(retainedIds.size ? { id: { notIn: [...retainedIds] } } : {}) } });
      for (const [displayOrder, image] of data.images.entries()) {
        const imageData = { url: image.url, altText: image.altText || data.name, videoUrl: image.videoUrl || null, posterUrl: image.posterUrl || null, thumbnailUrl: image.thumbnailUrl || null, displayOrder };
        if (image.id && previousImages.some((existing) => existing.id === image.id)) await tx.productImage.update({ where: { id: image.id }, data: imageData });
        else await tx.productImage.create({ data: { ...imageData, productId: saved.id } });
      }
      const previousVariants = await tx.productVariant.findMany({ where: { productId: saved.id } });
      const retainedVariantIds = data.variants.flatMap((item) => item.id && previousVariants.some((existing) => existing.id === item.id) ? [item.id] : []);
      await tx.productVariant.deleteMany({ where: { productId: saved.id, ...(retainedVariantIds.length ? { id: { notIn: retainedVariantIds } } : {}) } });
      for (const item of data.variants) {
        const variantData = { name: item.name, value: item.value, price: item.price, stock: item.stock, sku: item.sku || null };
        if (item.id && previousVariants.some((existing) => existing.id === item.id)) await tx.productVariant.update({ where: { id: item.id }, data: variantData });
        else await tx.productVariant.create({ data: { ...variantData, productId: saved.id } });
      }
      return tx.product.findUniqueOrThrow({ where: { id: saved.id }, include: { category: true, images: { orderBy: { displayOrder: "asc" } }, variants: { orderBy: { createdAt: "asc" } } } });
    });
    refresh([data.slug]);
    return NextResponse.json({ success: true, product });
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === "P2002") return NextResponse.json({ error: "That product URL slug is already in use.", fieldErrors: { slug: ["That URL slug is already in use."] } }, { status: 409 });
    if (code === "P2025") return NextResponse.json({ error: "Product not found. Reload the list and try again." }, { status: 404 });
    console.error("Product save failed:", error);
    return NextResponse.json({ error: "Product could not be saved. Your edits are still in the form; try again." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!await getAdminSession()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => null);
  const parsed = z.discriminatedUnion("action", [
    z.object({ action: z.literal("bulk-active"), ids: z.array(z.string()).min(1).max(200), isActive: z.boolean() }),
    z.object({ action: z.literal("bulk-price"), ids: z.array(z.string()).min(1).max(200), amount: z.number().finite(), mode: z.enum(["set", "increase", "decrease", "percent"]) }),
  ]).safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid bulk product update." }, { status: 400 });
  try {
    if (parsed.data.action === "bulk-active") {
      await prisma.product.updateMany({ where: { id: { in: parsed.data.ids } }, data: { isActive: parsed.data.isActive } });
    } else {
      const bulk = parsed.data;
      const items = await prisma.product.findMany({ where: { id: { in: bulk.ids } }, select: { id: true, basePrice: true } });
      await prisma.$transaction(items.map((item) => {
        const amount = bulk.amount;
        const price = bulk.mode === "set" ? amount : bulk.mode === "increase" ? item.basePrice + amount : bulk.mode === "decrease" ? item.basePrice - amount : item.basePrice * (1 + amount / 100);
        if (price < 0) throw new Error("Bulk price change cannot make a product price negative.");
        return prisma.product.update({ where: { id: item.id }, data: { basePrice: price } });
      }));
    }
    refresh();
    return NextResponse.json({ success: true, message: "Bulk product changes saved." });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Bulk product changes failed." }, { status: 400 }); }
}

export async function DELETE(req: NextRequest) {
  if (!await getAdminSession()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Product id is required." }, { status: 400 });
  try {
    const product = await prisma.product.findUnique({ where: { id }, select: { slug: true, orderItems: { select: { id: true }, take: 1 } } });
    if (!product) return NextResponse.json({ error: "Product not found." }, { status: 404 });
    if (product.orderItems.length) return NextResponse.json({ error: "Products linked to orders cannot be deleted." }, { status: 409 });
    await prisma.product.delete({ where: { id } });
    refresh([product.slug]);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Product delete failed:", error);
    return NextResponse.json({ error: "Product could not be deleted." }, { status: 500 });
  }
}
