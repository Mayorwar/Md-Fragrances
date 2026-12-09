import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/auth";
import prisma from "@/lib/prisma";

const nullableText = (max: number) =>
  z
    .string()
    .max(max)
    .nullable()
    .optional()
    .transform((v) => (v ?? "").trim());

const schema = z.object({
  categoryId: z.string().min(1).optional(),
  name: z.string().trim().min(1, "Category name is required.").max(100),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use a unique lowercase URL slug with hyphens."),
  description: nullableText(1000),
  imageUrl: nullableText(1000),
  videoUrl: nullableText(1000),
  posterUrl: nullableText(1000),
  displayOrder: z.coerce.number().int().nonnegative().default(0),
  status: z.enum(["ACTIVE", "COMING_SOON", "HIDDEN"]).default("ACTIVE"),
});

function refreshCategories() {
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath("/shop");
  revalidatePath("/shop/[slug]", "page");
  revalidatePath("/products/[slug]", "page");
  revalidatePath("/sitemap.xml");
}

export async function GET() {
  if (!(await getAdminSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const categories = await prisma.category.findMany({ orderBy: { displayOrder: "asc" } });
    return NextResponse.json(
      {
        categories: categories.map((c) => ({
          ...c,
          description: c.description ?? "",
          imageUrl: c.imageUrl ?? "",
          videoUrl: c.videoUrl ?? "",
          posterUrl: c.posterUrl ?? "",
        })),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Category load failed:", error);
    return NextResponse.json(
      { error: "Could not load categories from PostgreSQL. Refresh and try again." },
      { status: 503 }
    );
  }
}

export async function POST(req: NextRequest) {
  if (!(await getAdminSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid category." },
      { status: 400 }
    );
  }
  try {
    const { categoryId, ...data } = parsed.data;
    const category = categoryId
      ? await prisma.category.update({ where: { id: categoryId }, data })
      : await prisma.category.create({ data });
    refreshCategories();
    return NextResponse.json(
      {
        success: true,
        category: {
          ...category,
          description: category.description ?? "",
          imageUrl: category.imageUrl ?? "",
          videoUrl: category.videoUrl ?? "",
          posterUrl: category.posterUrl ?? "",
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    const prismaCode = (error as { code?: string }).code;
    const message =
      prismaCode === "P2002"
        ? "That category URL slug is already in use."
        : prismaCode === "P2025"
        ? "Category not found. Reload the list and try again."
        : "Category could not be saved. Check the fields and try again.";
    return NextResponse.json({ error: message }, { status: prismaCode === "P2002" ? 409 : 400 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!(await getAdminSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Category id is required." }, { status: 400 });
  try {
    const category = await prisma.category.findUnique({
      where: { id },
      select: { slug: true, _count: { select: { products: true } } },
    });
    if (!category) return NextResponse.json({ error: "Category not found." }, { status: 404 });
    if (category._count.products) {
      return NextResponse.json(
        { error: "This category contains products. Move or remove them before deleting the category." },
        { status: 409 }
      );
    }
    await prisma.category.delete({ where: { id } });
    refreshCategories();
    return NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Category could not be deleted." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  return POST(req);
}
