"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Plus, Trash2, Star, ChevronDown, ExternalLink, Loader2 } from "lucide-react";
import { formatNaira } from "@/lib/formatters";
import { MediaUploadField, type UploadedMedia } from "@/components/admin/MediaUploadField";
import type { SeedProduct } from "@/lib/seed-data";

type Product = Omit<SeedProduct, "id" | "variants" | "images"> & {
  id?: string;
  images: (SeedProduct["images"][number] & { id?: string; displayOrder?: number })[];
  variants: (Omit<SeedProduct["variants"][number], "id"> & { id?: string })[];
};

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const blank = (defaultCategorySlug = ""): Product => ({
  name: "",
  slug: "",
  description: "",
  categorySlug: defaultCategorySlug,
  basePrice: 0,
  compareAtPrice: undefined,
  totalStock: 10,
  isActive: true,
  isFeatured: false,
  isNew: true,
  attributes: {},
  seoTitle: "",
  seoDescription: "",
  images: [],
  variants: [],
});

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [draft, setDraft] = useState<Product | null>(null);
  const [initialDraft, setInitialDraft] = useState("");
  const [toast, setToast] = useState<{ text: string; isError: boolean } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<{ slug: string; name: string }[]>([]);
  const isDirty = Boolean(draft && JSON.stringify(draft) !== initialDraft);

  function showToast(text: string, isError = false) {
    setToast({ text, isError });
    setTimeout(() => {
      setToast((curr) => (curr?.text === text ? null : curr));
    }, 4500);
  }

  async function load() {
    setLoading(true);
    try {
      const [productResponse, categoryResponse] = await Promise.all([
        fetch("/api/admin/products", { cache: "no-store" }),
        fetch("/api/admin/categories", { cache: "no-store" }),
      ]);
      const productsData = await productResponse.json();
      const categoriesData = await categoryResponse.json();
      if (!productResponse.ok) throw new Error(productsData.error || "Could not load products.");
      if (!categoryResponse.ok) throw new Error(categoriesData.error || "Could not load categories.");
      setProducts(
        productsData.products.map((product: any) => ({
          id: product.id,
          name: product.name,
          slug: product.slug,
          description: product.description || "",
          categorySlug: product.category.slug,
          basePrice: product.basePrice,
          compareAtPrice: product.compareAtPrice ?? undefined,
          totalStock: product.totalStock,
          isActive: product.isActive,
          isFeatured: product.isFeatured,
          isNew: product.isNew,
          attributes: product.attributes || {},
          seoTitle: product.seoTitle || "",
          seoDescription: product.seoDescription || "",
          images: product.images.map((image: any) => ({
            id: image.id,
            url: image.url,
            altText: image.altText || product.name,
            videoUrl: image.videoUrl,
            posterUrl: image.posterUrl,
            thumbnailUrl: image.thumbnailUrl,
          })),
          variants: product.variants.map((variant: any) => ({
            id: variant.id,
            name: variant.name,
            value: variant.value,
            price: variant.price,
            stock: variant.stock,
            sku: variant.sku || "",
          })),
        }))
      );
      setCategories(
        categoriesData.categories
          .filter((category: any) => category.status !== "HIDDEN")
          .map((category: any) => ({ slug: category.slug, name: category.name }))
      );
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not load products.", true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  function beginEdit(product: Product | null) {
    const value = product ? structuredClone(product) : blank(categories[0]?.slug || "");
    setDraft(value);
    setInitialDraft(JSON.stringify(value));
    setErrors({});
  }

  function cancelEdit() {
    if (isDirty && !window.confirm("Discard unsaved perfume changes?")) return;
    setDraft(null);
    setErrors({});
  }

  function patch(value: Partial<Product>) {
    setDraft((current) => (current ? { ...current, ...value } : current));
  }

  async function save() {
    if (!draft) return;
    const finalSlug = draft.slug.trim() || slugify(draft.name);
    setSaving(true);
    setErrors({});
    try {
      const response = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...draft, slug: finalSlug }),
      });
      const data = await response.json();
      if (!response.ok) {
        const fieldErrors: Record<string, string> = {};
        for (const [field, values] of Object.entries(data.fieldErrors || {})) {
          fieldErrors[field] = Array.isArray(values) ? String(values[0]) : String(values);
        }
        setErrors(fieldErrors);
        throw new Error(data.error || "Perfume could not be saved.");
      }
      showToast(`Saved “${data.product.name}” — live on the store now.`);
      setDraft(null);
      setInitialDraft("");
      await load();
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Perfume could not be saved.", true);
    } finally {
      setSaving(false);
    }
  }

  function uploaded(media: UploadedMedia) {
    setDraft((current) =>
      current
        ? {
            ...current,
            images: [
              ...current.images,
              {
                url: media.url,
                posterUrl: media.posterUrl || media.url,
                thumbnailUrl: media.thumbnailUrl,
                videoUrl: media.videoUrl,
                altText: current.name,
              },
            ],
          }
        : current
    );
  }

  async function remove(product: Product) {
    if (!product.id || !window.confirm(`Delete “${product.name}”?`)) return;
    try {
      const response = await fetch(`/api/admin/products?id=${encodeURIComponent(product.id)}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Product could not be deleted.");
      showToast(`Deleted “${product.name}”.`);
      await load();
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Product could not be deleted.", true);
    }
  }

  const fieldError = (key: string) =>
    errors[key] && (
      <span role="alert" className="mt-1 block text-xs text-red-700">
        {errors[key]}
      </span>
    );

  return (
    <main className="space-y-6 pb-16">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 tracking-tight">
            Perfumes ({products.length})
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            Add or edit perfumes, prices, bottle sizes, and photos.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/shop"
            target="_blank"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
          >
            Preview shop <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#6B4226] hover:bg-[#4A2C17] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition"
            onClick={() => beginEdit(null)}
          >
            <Plus className="h-4 w-4" /> Add Perfume
          </button>
        </div>
      </header>

      {/* Clean Product Editor Modal/Card */}
      {draft && (
        <section className="space-y-5 rounded-2xl border border-stone-200 bg-white p-6 shadow-clean">
          <div className="flex items-center justify-between pb-3 border-b border-stone-100">
            <h2 className="text-base font-bold text-stone-900">
              {draft.id ? `Edit ${draft.name}` : "New Perfume"}
            </h2>
            <button
              type="button"
              onClick={cancelEdit}
              className="text-xs font-semibold text-stone-500 hover:text-stone-900"
            >
              Close
            </button>
          </div>

          {/* Core Essentials */}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-xs font-semibold text-stone-700">
              Perfume Name *
              <input
                className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-normal outline-none focus:border-brand"
                placeholder="e.g. Oud Noir Extrait"
                maxLength={160}
                value={draft.name}
                onChange={(e) => {
                  const nextName = e.target.value;
                  patch(
                    !draft.id && (!draft.slug || draft.slug === slugify(draft.name))
                      ? { name: nextName, slug: slugify(nextName) }
                      : { name: nextName }
                  );
                }}
              />
              {fieldError("name")}
            </label>

            <label className="text-xs font-semibold text-stone-700">
              Category *
              <select
                className="mt-1 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-normal outline-none focus:border-brand"
                value={draft.categorySlug}
                onChange={(e) => patch({ categorySlug: e.target.value })}
              >
                <option value="">Choose a category</option>
                {categories.map((category) => (
                  <option key={category.slug} value={category.slug}>
                    {category.name}
                  </option>
                ))}
              </select>
              {fieldError("categorySlug")}
            </label>

            <label className="text-xs font-semibold text-stone-700">
              Price (₦) *
              <input
                className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-normal outline-none focus:border-brand"
                type="number"
                min="0"
                step="0.01"
                value={draft.basePrice}
                onChange={(e) => patch({ basePrice: Number(e.target.value) })}
              />
              {fieldError("basePrice")}
            </label>

            <label className="text-xs font-semibold text-stone-700">
              Stock Quantity *
              <input
                className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-normal outline-none focus:border-brand"
                type="number"
                min="0"
                step="1"
                value={draft.totalStock}
                onChange={(e) => patch({ totalStock: Number(e.target.value) })}
              />
              {fieldError("totalStock")}
            </label>

            <label className="text-xs font-semibold text-stone-700 sm:col-span-2">
              Description
              <textarea
                className="mt-1 block min-h-24 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-normal outline-none focus:border-brand"
                placeholder="Describe the scent notes, longevity, and mood..."
                maxLength={10000}
                value={draft.description}
                onChange={(e) => patch({ description: e.target.value })}
              />
              {fieldError("description")}
            </label>
          </div>

          {/* Simple Visibility Toggles */}
          <div className="flex flex-wrap gap-5 text-xs font-semibold text-stone-700">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.isActive}
                onChange={(e) => patch({ isActive: e.target.checked })}
              />
              Visible on store
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.isFeatured}
                onChange={(e) => patch({ isFeatured: e.target.checked })}
              />
              <Star className="h-3.5 w-3.5 text-brand" /> Best Seller
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.isNew}
                onChange={(e) => patch({ isNew: e.target.checked })}
              />
              New Arrival
            </label>
          </div>

          {/* Photos & Video */}
          <div className="space-y-3 rounded-xl border border-stone-200 p-4">
            <h3 className="text-xs font-bold text-stone-800 uppercase tracking-wider">
              Photos & Video
            </h3>
            {draft.images.length > 0 && (
              <div className="flex flex-wrap gap-3">
                {draft.images.map((image, index) => (
                  <div
                    key={image.id || index}
                    className="relative w-24 rounded-xl border border-stone-200 bg-stone-50 p-1.5 space-y-1.5"
                  >
                    <Image
                      src={image.thumbnailUrl || image.posterUrl || image.url}
                      alt={image.altText || draft.name || "Perfume photo"}
                      width={84}
                      height={96}
                      className="h-24 w-full rounded-lg object-cover"
                    />
                    <div className="flex items-center justify-between text-[10px]">
                      {index === 0 ? (
                        <span className="font-bold text-brand">Main</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            patch({
                              images: [image, ...draft.images.filter((_, i) => i !== index)],
                            })
                          }
                          className="text-stone-600 hover:underline"
                        >
                          Set main
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          patch({ images: draft.images.filter((_, i) => i !== index) })
                        }
                        className="text-red-700 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <MediaUploadField label="Upload Photo or Video" onUploaded={uploaded} />
          </div>

          {/* Bottle Sizes / Variants */}
          <div className="space-y-3 rounded-xl border border-stone-200 p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-stone-800 uppercase tracking-wider">
                Bottle Sizes (Optional)
              </h3>
              <button
                type="button"
                className="text-xs font-semibold text-brand hover:underline"
                onClick={() =>
                  patch({
                    variants: [
                      ...draft.variants,
                      {
                        name: "Size",
                        value: draft.variants.length === 0 ? "50ml" : "100ml",
                        price: draft.basePrice,
                        stock: draft.totalStock,
                        sku: "",
                      },
                    ],
                  })
                }
              >
                + Add size
              </button>
            </div>

            {draft.variants.map((variant, index) => (
              <div
                key={variant.id || index}
                className="grid gap-2 sm:grid-cols-[1fr_1fr_1fr_auto] items-end rounded-xl bg-stone-50 p-3"
              >
                <label className="text-xs font-semibold text-stone-600">
                  Size
                  <input
                    className="mt-1 block w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-normal"
                    placeholder="e.g. 50ml"
                    value={variant.value}
                    onChange={(e) =>
                      patch({
                        variants: draft.variants.map((item, i) =>
                          i === index ? { ...item, value: e.target.value } : item
                        ),
                      })
                    }
                  />
                </label>
                <label className="text-xs font-semibold text-stone-600">
                  Price (₦)
                  <input
                    type="number"
                    min="0"
                    className="mt-1 block w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-normal"
                    value={variant.price}
                    onChange={(e) =>
                      patch({
                        variants: draft.variants.map((item, i) =>
                          i === index ? { ...item, price: Number(e.target.value) } : item
                        ),
                      })
                    }
                  />
                </label>
                <label className="text-xs font-semibold text-stone-600">
                  Stock
                  <input
                    type="number"
                    min="0"
                    className="mt-1 block w-full rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-normal"
                    value={variant.stock}
                    onChange={(e) =>
                      patch({
                        variants: draft.variants.map((item, i) =>
                          i === index ? { ...item, stock: Number(e.target.value) } : item
                        ),
                      })
                    }
                  />
                </label>
                <button
                  type="button"
                  onClick={() =>
                    patch({ variants: draft.variants.filter((_, i) => i !== index) })
                  }
                  className="p-2 text-red-700 hover:bg-red-50 rounded-lg"
                  aria-label="Delete size"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Collapsible Advanced Options */}
          <details className="rounded-xl border border-stone-200 overflow-hidden">
            <summary className="px-4 py-3 cursor-pointer text-xs font-bold text-stone-600 flex items-center justify-between hover:bg-stone-50">
              <span>More Options (URL Slug, Compare-At Price, Scent Notes & SEO)</span>
              <ChevronDown className="w-4 h-4 text-stone-400" />
            </summary>
            <div className="p-4 pt-2 border-t border-stone-100 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-semibold text-stone-700">
                  URL Slug
                  <input
                    className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-mono font-normal"
                    value={draft.slug}
                    onChange={(e) => patch({ slug: slugify(e.target.value) })}
                  />
                  {fieldError("slug")}
                </label>
                <label className="text-xs font-semibold text-stone-700">
                  Original / Compare-at Price (₦)
                  <input
                    type="number"
                    min="0"
                    className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-normal"
                    value={draft.compareAtPrice ?? ""}
                    onChange={(e) =>
                      patch({
                        compareAtPrice:
                          e.target.value === "" ? undefined : Number(e.target.value),
                      })
                    }
                  />
                </label>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-stone-700">
                    Fragrance Notes & Details (e.g. Concentration, Top Notes)
                  </span>
                  <button
                    type="button"
                    className="text-xs font-semibold text-brand hover:underline"
                    onClick={() => {
                      let key = "Notes";
                      let i = 2;
                      while (Object.prototype.hasOwnProperty.call(draft.attributes, key)) {
                        key = `Detail ${i++}`;
                      }
                      patch({ attributes: { ...draft.attributes, [key]: "" } });
                    }}
                  >
                    + Add note
                  </button>
                </div>
                {Object.entries(draft.attributes).map(([key, value], index) => (
                  <div key={`${key}-${index}`} className="grid gap-2 sm:grid-cols-[1fr_2fr_auto]">
                    <input
                      className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
                      value={key}
                      onChange={(e) => {
                        const next = Object.entries(draft.attributes);
                        next[index] = [e.target.value, value];
                        patch({ attributes: Object.fromEntries(next) });
                      }}
                    />
                    <input
                      className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
                      value={value}
                      onChange={(e) =>
                        patch({ attributes: { ...draft.attributes, [key]: e.target.value } })
                      }
                    />
                    <button
                      type="button"
                      className="text-xs text-red-700 px-2"
                      onClick={() => {
                        const next = { ...draft.attributes };
                        delete next[key];
                        patch({ attributes: next });
                      }}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </details>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => void save()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#6B4226] hover:bg-[#4A2C17] px-5 py-2.5 text-xs font-bold text-white shadow-sm transition disabled:opacity-50"
            >
              {saving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving…
                </>
              ) : (
                "Save Perfume"
              )}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={cancelEdit}
              className="rounded-xl border border-stone-300 px-4 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              Cancel
            </button>
          </div>
        </section>
      )}

      {/* Product List */}
      {loading ? (
        <p role="status" className="p-10 text-center text-xs text-stone-500">
          Loading perfumes…
        </p>
      ) : products.length === 0 && !draft ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-12 text-center space-y-3">
          <p className="text-sm font-semibold text-stone-800">No perfumes added yet</p>
          <p className="text-xs text-stone-500">
            Click <strong>Add Perfume</strong> above to list your first fragrance on the store.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {products.map((product) => (
            <div
              key={product.id}
              className="flex flex-wrap items-center gap-4 rounded-2xl border border-stone-200 bg-white p-3.5 shadow-clean"
            >
              {product.images[0] ? (
                <Image
                  src={
                    product.images[0].thumbnailUrl ||
                    product.images[0].posterUrl ||
                    product.images[0].url
                  }
                  alt={product.name}
                  width={48}
                  height={48}
                  className="h-12 w-12 rounded-xl object-cover border border-stone-200"
                />
              ) : (
                <div className="h-12 w-12 rounded-xl bg-stone-100 border border-stone-200 flex items-center justify-center text-[10px] text-stone-400">
                  No img
                </div>
              )}

              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm text-stone-900 truncate">{product.name}</p>
                <p className="text-xs text-stone-500">
                  {formatNaira(product.basePrice)} · {product.totalStock} in stock
                  {!product.isActive && " · Hidden"}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => beginEdit(product)}
                  className="rounded-xl bg-stone-100 hover:bg-stone-200 px-3.5 py-2 text-xs font-semibold text-stone-900 transition"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => void remove(product)}
                  aria-label={`Delete ${product.name}`}
                  className="rounded-xl border border-stone-200 hover:border-red-300 hover:bg-red-50 p-2 text-red-700 transition"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Floating Fixed Toast Feedback */}
      {toast && (
        <div
          role={toast.isError ? "alert" : "status"}
          className={`fixed bottom-5 right-5 z-50 max-w-sm rounded-xl px-4 py-3 text-xs font-semibold shadow-elevated border ${
            toast.isError
              ? "bg-red-50 border-red-200 text-red-800"
              : "bg-stone-900 border-white/15 text-white"
          }`}
        >
          {toast.text}
        </div>
      )}
    </main>
  );
}
