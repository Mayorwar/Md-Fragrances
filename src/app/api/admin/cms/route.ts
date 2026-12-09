import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { revalidatePath, revalidateTag } from "next/cache";
import { getAdminSession } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { DEFAULT_BRAND, DEFAULT_NAV, DEFAULT_SECTIONS, DEFAULT_PAGES, getCMS } from "@/lib/cms";
import { sanitizeRichTextHtml } from "@/lib/sanitize-html";

const str = (max: number) => z.string().max(max).nullable().optional().transform((v) => v ?? "");
const keys = ["homepage", "navigation", "brand", "pages"] as const;
const link = z.object({ id: z.string(), label: z.string().min(1).max(80), href: z.string().min(1).max(300), visible: z.boolean(), order: z.coerce.number().int() });
const section = z.object({ id: z.string(), type: z.enum(["Hero", "Announcement bar", "Category tiles", "Product grid", "Trust strip", "Image banner", "Rich text block"]), title: str(100), headline: str(200), subtext: str(1000), buttonText: str(80), buttonLink: str(300), image: str(1000), videoUrl: str(1000), background: str(100), visible: z.boolean(), productSource: str(100) });
const payloads = {
  homepage: z.array(section).max(30),
  navigation: z.object({ header: z.array(link).max(40), footer: z.array(link).max(60) }),
  brand: z.object({
    name: z.string().trim().min(1).max(100),
    logo: str(1000),
    favicon: str(1000),
    accent: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#6B4226"),
    font: z.enum(["Inter", "Plus Jakarta Sans"]).default("Plus Jakarta Sans"),
    palette: z.object({ accent: z.string().regex(/^#[0-9a-fA-F]{6}$/), accentDark: z.string().regex(/^#[0-9a-fA-F]{6}$/), accentLight: z.string().regex(/^#[0-9a-fA-F]{6}$/), accentSoft: z.string().regex(/^#[0-9a-fA-F]{6}$/), bgPrimary: z.string().regex(/^#[0-9a-fA-F]{6}$/), bgSurface: z.string().regex(/^#[0-9a-fA-F]{6}$/), textMain: z.string().regex(/^#[0-9a-fA-F]{6}$/), textMuted: z.string().regex(/^#[0-9a-fA-F]{6}$/), borderSubtle: z.string().regex(/^#[0-9a-fA-F]{6}$/) }).optional(),
    glassStyle: z.enum(["off", "subtle", "medium", "strong"]).optional(),
    animations: z.enum(["off", "reduced", "full"]).optional(),
    refraction: z.boolean().optional(),
    marquee: z.boolean().optional(),
    cursorEffects: z.boolean().optional(),
    marqueeItems: z.array(z.string().max(120)).max(12).optional(),
    tabLabels: z.object({ home: z.string().min(1).max(20), shop: z.string().min(1).max(20), search: z.string().min(1).max(20), wishlist: z.string().min(1).max(20), cart: z.string().min(1).max(20) }).optional(),
  }),
  pages: z.record(z.object({ title: z.string().min(1).max(160), slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/), content: z.string().max(50000), published: z.boolean(), menu: z.enum(["none", "header", "footer"]), faqs: z.array(z.object({ q: z.string().max(300), a: z.string().max(3000) })).optional() })),
};
export async function GET() {
  if (!(await getAdminSession())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const [homepage, navigation, brand, pages] = await Promise.all([
      getCMS("cms_homepage", DEFAULT_SECTIONS),
      getCMS("cms_navigation", DEFAULT_NAV),
      getCMS("cms_brand", DEFAULT_BRAND),
      getCMS("cms_pages", DEFAULT_PAGES),
    ]);
    return NextResponse.json({ homepage, navigation, brand, pages }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "CMS database unavailable. Check PostgreSQL and DATABASE_URL." }, { status: 503 });
  }
}
export async function PUT(req: NextRequest) {
  if (!(await getAdminSession())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const body = await req.json();
    const parsed = z.object({ key: z.enum(keys), value: z.unknown() }).safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    const key = parsed.data.key;
    const check = payloads[key].safeParse(parsed.data.value);
    if (!check.success) return NextResponse.json({ error: check.error.issues[0]?.message || "Invalid content" }, { status: 400 });
    let value: any = check.data;
    if (key === "pages") {
      const entries = Object.entries(value);
      const slugs = entries.map(([slug, p]: any) => p.slug || slug);
      if (new Set(slugs).size !== slugs.length) return NextResponse.json({ error: "Page URL slugs must be unique" }, { status: 400 });
      for (const [slug, p] of entries as [string, any][]) if (p.slug !== slug) return NextResponse.json({ error: "Page key must match its URL slug" }, { status: 400 });
      value = Object.fromEntries(entries.map(([slug, p]: any) => [slug, { ...p, content: sanitizeRichTextHtml(p.content), faqs: p.faqs?.map((f: any) => ({ ...f, a: sanitizeRichTextHtml(f.a) })) }]));
    }
    await prisma.siteSetting.upsert({ where: { key: `cms_${key}` }, update: { value }, create: { key: `cms_${key}`, value } });
    if (key === "brand" && value?.name) {
      await prisma.siteSettings.updateMany({ where: { id: "default" }, data: { brandName: value.name } }).catch(() => {});
      revalidateTag("site-settings");
    }
    revalidatePath("/", "layout");
    revalidatePath("/[slug]", "page");
    revalidatePath("/");
    revalidatePath("/shop");
    revalidatePath("/shop/[slug]", "page");
    revalidatePath("/about");
    revalidatePath("/contact");
    revalidatePath("/faq");
    revalidatePath("/delivery-returns");
    revalidatePath("/cart");
    revalidatePath("/checkout");
    return NextResponse.json({ success: true, value }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Save failed" }, { status: 500 });
  }
}
