import prisma from "@/lib/prisma";
import {
  SEED_CATEGORIES,
  SEED_HERO_SETTINGS,
  type SeedProduct,
  type SeedCategory,
} from "@/lib/seed-data";

import { calculateLiveOrderDeliveryFee } from "@/lib/delivery";

export interface ProductFilterOptions {
  categorySlug?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  variantValue?: string;
  sort?: "newest" | "price_asc" | "price_desc" | "featured";
  page?: number;
  limit?: number;
}

export interface RecalculatedCartItem {
  productId: string;
  variantId?: string | null;
  name: string;
  variantLabel: string | null;
  unitPrice: number;
  quantity: number;
  totalPrice: number;
  imageUrl: string;
}

export interface RecalculatedCheckout {
  items: RecalculatedCartItem[];
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  state: string;
}

/**
 * Fetch categories (active by default)
 */
export async function getCategories(includeHidden = false): Promise<SeedCategory[]> {
  const production = process.env.NODE_ENV === "production";
  try {
      const categories = await prisma.category.findMany({
        where: includeHidden ? {} : { status: "ACTIVE" },
        orderBy: { displayOrder: "asc" },
      });
      return categories.map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          description: c.description || "",
          imageUrl: c.imageUrl || "",
          videoUrl: c.videoUrl || "",
          posterUrl: c.posterUrl || "",
          status: c.status as "ACTIVE" | "COMING_SOON" | "HIDDEN",
          displayOrder: c.displayOrder,
        }));
  } catch (e) {
    if (production) throw new Error("Category database unavailable. Check PostgreSQL and DATABASE_URL.", {cause:e});
  }
  return SEED_CATEGORIES.filter((c) => includeHidden || c.status === "ACTIVE");
}

/**
 * Fetch filtered products
 */
export async function getProducts(options: ProductFilterOptions = {}) {
  const {
    categorySlug,
    search,
    minPrice,
    maxPrice,
    variantValue,
    sort = "newest",
    page = 1,
    limit = 24,
  } = options;

  const rows = await prisma.product.findMany({
    where: {
      isActive: true,
      category: {
        status: "ACTIVE",
        ...(categorySlug && categorySlug !== "all"
          ? { slug: { equals: categorySlug, mode: "insensitive" as const } }
          : {}),
      },
      ...(search?.trim()
        ? { OR: [
            { name: { contains: search.trim(), mode: "insensitive" as const } },
            { description: { contains: search.trim(), mode: "insensitive" as const } },
          ] }
        : {}),
      ...(minPrice !== undefined || maxPrice !== undefined
        ? { basePrice: { ...(minPrice !== undefined ? { gte: minPrice } : {}), ...(maxPrice !== undefined ? { lte: maxPrice } : {}) } }
        : {}),
      ...(variantValue
        ? { variants: { some: { value: { equals: variantValue, mode: "insensitive" as const } } } }
        : {}),
    },
    include: { category: true, images: { orderBy: { displayOrder: "asc" } }, variants: { orderBy: { createdAt: "asc" } } },
    orderBy: sort === "price_asc" ? { basePrice: "asc" } : sort === "price_desc" ? { basePrice: "desc" } : sort === "featured" ? [{ isFeatured: "desc" }, { createdAt: "desc" }] : { createdAt: "desc" },
  });
  let list: SeedProduct[] = rows.map(p => ({ id:p.id,name:p.name,slug:p.slug,description:p.description,categorySlug:p.category.slug,basePrice:p.basePrice,compareAtPrice:p.compareAtPrice ?? undefined,totalStock:p.totalStock,isActive:p.isActive,isFeatured:p.isFeatured,isNew:p.isNew,attributes:(p.attributes as Record<string,string>)||{},seoTitle:p.seoTitle,seoDescription:p.seoDescription,images:p.images.map(i=>({url:i.url,altText:i.altText||p.name,videoUrl:i.videoUrl,posterUrl:i.posterUrl,thumbnailUrl:i.thumbnailUrl})),variants:p.variants.map(v=>({id:v.id,name:v.name,value:v.value,price:v.price,stock:v.stock,sku:v.sku||""})) }));

  // Category filter
  if (categorySlug && categorySlug !== "all") {
    list = list.filter((p) => p.categorySlug.toLowerCase() === categorySlug.toLowerCase());
  }

  // Active filter
  list = list.filter((p) => p.isActive);

  // Search filter
  if (search && search.trim()) {
    const q = search.trim().toLowerCase();
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        Object.values(p.attributes).some((v) => v.toLowerCase().includes(q))
    );
  }

  // Price filter
  if (typeof minPrice === "number") {
    list = list.filter((p) => p.basePrice >= minPrice);
  }
  if (typeof maxPrice === "number") {
    list = list.filter((p) => p.basePrice <= maxPrice);
  }

  // Variant value filter
  if (variantValue) {
    list = list.filter((p) =>
      p.variants.some((v) => v.value.toLowerCase() === variantValue.toLowerCase())
    );
  }

  // Sorting
  if (sort === "price_asc") {
    list.sort((a, b) => a.basePrice - b.basePrice);
  } else if (sort === "price_desc") {
    list.sort((a, b) => b.basePrice - a.basePrice);
  } else if (sort === "featured") {
    list.sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0));
  } else {
    // Newest
    list.sort((a, b) => (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0));
  }

  const total = list.length;
  const startIndex = (page - 1) * limit;
  const paginated = list.slice(startIndex, startIndex + limit);

  return {
    products: paginated,
    total,
    page,
    totalPages: Math.ceil(total / limit),
  };
}

/**
 * Fetch single product by slug
 */
export async function getProductBySlug(slug: string): Promise<SeedProduct | null> {
  try {
    const p = await prisma.product.findFirst({
      where: {
        slug: { equals: slug.trim(), mode: "insensitive" },
        isActive: true,
        category: { status: "ACTIVE" },
      },
      include: {
        category: true,
        images: { orderBy: { displayOrder: "asc" } },
        variants: { orderBy: { createdAt: "asc" } },
      },
    });
    if (p) {
      return {
        id: p.id,
        name: p.name,
        slug: p.slug,
        description: p.description,
        categorySlug: p.category.slug,
        basePrice: p.basePrice,
        compareAtPrice: p.compareAtPrice ?? undefined,
        totalStock: p.totalStock,
        isActive: p.isActive,
        isFeatured: p.isFeatured,
        isNew: p.isNew,
        attributes: (p.attributes as Record<string, string>) || {},
        seoTitle: p.seoTitle,
        seoDescription: p.seoDescription,
        images: p.images.map((img) => ({
          url: img.url,
          altText: img.altText || p.name,
          videoUrl: img.videoUrl,
          posterUrl: img.posterUrl,
          thumbnailUrl: img.thumbnailUrl,
        })),
        variants: p.variants.map((v) => ({
          id: v.id,
          name: v.name,
          value: v.value,
          price: v.price,
          stock: v.stock,
          sku: v.sku || "",
        })),
      };
    }
  } catch (e) {
    throw e;
  }
  return null;
}

export async function getFeaturedProducts(limit = 4): Promise<SeedProduct[]> {
  const result = await getProducts({ sort: "featured", limit });
  return result.products.filter((p) => p.isFeatured);
}

export async function getNewArrivals(limit = 4): Promise<SeedProduct[]> {
  const result = await getProducts({ sort: "newest", limit });
  return result.products;
}

export async function getRelatedProducts(categorySlug: string, currentSlug: string, limit = 4): Promise<SeedProduct[]> {
  const { products } = await getProducts({ categorySlug, limit: 10 });
  return products.filter((p) => p.slug !== currentSlug).slice(0, limit);
}

/**
 * Recalculate cart items on the server.
 * NEVER trust client totals, prices, or delivery fees.
 */
export async function recalculateServerCheckout(
  rawItems: { productId: string; variantId?: string | null; quantity: number }[],
  stateName: string,
  isPickup?: boolean
): Promise<RecalculatedCheckout> {
  const validatedItems: RecalculatedCartItem[] = [];
  let subtotal = 0;

  for (const item of rawItems) {
    if (!item.productId || item.quantity <= 0) continue;

    const row = await prisma.product.findFirst({ where: { OR: [{ id: item.productId }, { slug: item.productId }] }, include: { category: true, images: { orderBy: { displayOrder: "asc" } }, variants: true } });
    const product: SeedProduct | undefined = row ? { id:row.id,name:row.name,slug:row.slug,description:row.description,categorySlug:row.category.slug,basePrice:row.basePrice,compareAtPrice:row.compareAtPrice??undefined,totalStock:row.totalStock,isActive:row.isActive,isFeatured:row.isFeatured,isNew:row.isNew,attributes:(row.attributes as Record<string,string>)||{},seoTitle:row.seoTitle,seoDescription:row.seoDescription,images:row.images.map(i=>({url:i.url,altText:i.altText||row.name,videoUrl:i.videoUrl,posterUrl:i.posterUrl,thumbnailUrl:i.thumbnailUrl})),variants:row.variants.map(v=>({id:v.id,name:v.name,value:v.value,price:v.price,stock:v.stock,sku:v.sku||""})) } : undefined;
    if (!product || !product.isActive || row?.category.status !== "ACTIVE") {
      throw new Error(`Product ${item.productId} is no longer available.`);
    }

    let unitPrice = product.basePrice;
    let variantLabel: string | null = null;
    let variantId = item.variantId;
    let availableStock = product.totalStock;

    if (item.variantId) {
      const variant = product.variants.find((v) => v.id === item.variantId || v.value === item.variantId);
      if (!variant) {
        throw new Error(`The selected option for ${product.name} is no longer available.`);
      }
      unitPrice = variant.price;
      variantLabel = `${variant.name}: ${variant.value}`;
      variantId = variant.id;
      availableStock = variant.stock;
    }

    if (availableStock <= 0) {
      throw new Error(`${product.name}${variantLabel ? ` (${variantLabel})` : ""} is currently out of stock.`);
    }
    if (item.quantity > availableStock) {
      throw new Error(`Only ${availableStock} unit(s) of ${product.name}${variantLabel ? ` (${variantLabel})` : ""} available in stock.`);
    }

    const itemTotal = unitPrice * item.quantity;
    subtotal += itemTotal;

    validatedItems.push({
      productId: product.id,
      variantId: variantId || null,
      name: product.name,
      variantLabel,
      unitPrice,
      quantity: item.quantity,
      totalPrice: itemTotal,
      imageUrl: product.images[0]?.url || "/placeholder.svg",
    });
  }

  // Delivery fee calculated dynamically from live database rules & thresholds
  const deliveryResult = await calculateLiveOrderDeliveryFee({
    state: stateName,
    subtotal,
    isPickup,
  });

  const deliveryFee = deliveryResult.fee;
  const totalAmount = subtotal + deliveryFee;

  return {
    items: validatedItems,
    subtotal,
    deliveryFee,
    totalAmount,
    state: stateName,
  };
}

export async function getHeroSettings() {
  return { ...SEED_HERO_SETTINGS, imageUrl: "" };
}
