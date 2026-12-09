export interface SeedCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  videoUrl?: string | null;
  posterUrl?: string | null;
  status: "ACTIVE" | "COMING_SOON" | "HIDDEN";
  displayOrder: number;
}

export interface SeedVariant {
  id: string;
  name: string;
  value: string;
  price: number;
  stock: number;
  sku: string;
}

export interface SeedProduct {
  id: string;
  name: string;
  slug: string;
  description: string;
  categorySlug: string;
  basePrice: number;
  compareAtPrice?: number;
  totalStock: number;
  isActive: boolean;
  isFeatured: boolean;
  isNew: boolean;
  attributes: Record<string, string>;
  images: { url: string; altText: string; videoUrl?: string | null; posterUrl?: string | null; thumbnailUrl?: string | null }[];
  seoTitle?: string | null;
  seoDescription?: string | null;
  variants: SeedVariant[];
}

export const SEED_CATEGORIES: SeedCategory[] = [
  {
    id: "cat_perfumes",
    name: "Perfumes",
    slug: "perfumes",
    description: "Signature fragrances, concentrated extraits, and long-lasting eau de parfums curated for presence and elegance.",
    imageUrl: "",
    status: "ACTIVE",
    displayOrder: 1,
  },
  {
    id: "cat_watches",
    name: "Watches",
    slug: "watches",
    description: "Precision chronographs, minimalist timepieces, and automatic watches designed for understated refinement.",
    imageUrl: "",
    status: "HIDDEN",
    displayOrder: 2,
  },
  {
    id: "cat_corporate",
    name: "Corporate Wear",
    slug: "corporate-wear",
    description: "Tailored blazers, refined dress shirts, and executive essentials cut for modern confidence.",
    imageUrl: "",
    status: "HIDDEN",
    displayOrder: 3,
  },
];

export const SEED_PRODUCTS: SeedProduct[] = [];
export const SEED_HERO_SETTINGS = {
  headline: "Modern Elegance. Crafted for Distinction.",
  subtext: "Explore our signature collection of long-lasting fragrances and modern luxury essentials. Handcrafted for the Nigerian climate, delivered nationwide.",
  ctaText: "Shop the Collection",
  ctaLink: "/shop",
  imageUrl: "",
  announcementText: "Free delivery across Lagos on orders over ₦100,000 | Fast dispatch nationwide",
};
