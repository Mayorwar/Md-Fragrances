"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Trash2, Check, ChevronDown, ExternalLink, Loader2 } from "lucide-react";
import { MediaUploadField } from "@/components/admin/MediaUploadField";

type Cat = {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  videoUrl?: string | null;
  posterUrl?: string | null;
  displayOrder: number;
  status: "ACTIVE" | "COMING_SOON" | "HIDDEN";
};

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const draftCategory = (order: number): Cat => ({
  id: `draft-${crypto.randomUUID()}`,
  name: "",
  slug: "",
  description: "",
  imageUrl: "",
  videoUrl: "",
  posterUrl: "",
  status: "ACTIVE",
  displayOrder: order,
});

export default function CategoriesPage() {
  const [cats, setCats] = useState<Cat[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [savedId, setSavedId] = useState("");
  const [cardErrors, setCardErrors] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<{ text: string; isError: boolean } | null>(null);

  function showToast(text: string, isError = false) {
    setToast({ text, isError });
    setTimeout(() => {
      setToast((current) => (current?.text === text ? null : current));
    }, 4500);
  }

  async function load() {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/categories", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load categories.");
      setCats(
        (data.categories || []).map((c: any) => ({
          ...c,
          description: c.description ?? "",
          imageUrl: c.imageUrl ?? "",
          videoUrl: c.videoUrl ?? "",
          posterUrl: c.posterUrl ?? "",
        }))
      );
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Could not load categories.", true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const updateCat = (id: string, patch: Partial<Cat>) => {
    setCats((items) => items.map((cat) => (cat.id === id ? { ...cat, ...patch } : cat)));
    setCardErrors((prev) => {
      if (!prev[id]) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  async function save(cat: Cat) {
    const isDraft = cat.id.startsWith("draft-");
    const cleanName = cat.name.trim();
    const cleanSlug = (cat.slug.trim() || slugify(cleanName)).toLowerCase();

    if (!cleanName) {
      setCardErrors((prev) => ({ ...prev, [cat.id]: "Enter a category name before saving." }));
      return;
    }
    if (!cleanSlug) {
      setCardErrors((prev) => ({ ...prev, [cat.id]: "Enter a valid name or URL slug." }));
      return;
    }

    setBusyId(cat.id);
    setCardErrors((prev) => {
      const next = { ...prev };
      delete next[cat.id];
      return next;
    });

    try {
      const response = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId: isDraft ? undefined : cat.id,
          name: cleanName,
          slug: cleanSlug,
          description: cat.description ?? "",
          imageUrl: cat.imageUrl ?? "",
          videoUrl: cat.videoUrl ?? "",
          posterUrl: cat.posterUrl ?? "",
          displayOrder: Number(cat.displayOrder) || 0,
          status: cat.status,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Category could not be saved.");

      const savedCat: Cat = {
        ...data.category,
        description: data.category.description ?? "",
        imageUrl: data.category.imageUrl ?? "",
        videoUrl: data.category.videoUrl ?? "",
        posterUrl: data.category.posterUrl ?? "",
      };

      setCats((items) => items.map((item) => (item.id === cat.id ? savedCat : item)));
      setSavedId(savedCat.id);
      setTimeout(() => setSavedId((curr) => (curr === savedCat.id ? "" : curr)), 3000);
      showToast(`Saved “${savedCat.name}” — live on the store now.`);
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Category save failed.";
      setCardErrors((prev) => ({ ...prev, [cat.id]: msg }));
      showToast(msg, true);
    } finally {
      setBusyId("");
    }
  }

  async function remove(cat: Cat) {
    if (cat.id.startsWith("draft-")) {
      setCats((items) => items.filter((item) => item.id !== cat.id));
      return;
    }
    if (!window.confirm(`Delete “${cat.name}”?`)) return;
    setBusyId(cat.id);
    try {
      const response = await fetch(`/api/admin/categories?id=${encodeURIComponent(cat.id)}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Category could not be deleted.");
      setCats((items) => items.filter((item) => item.id !== cat.id));
      showToast(`Deleted “${cat.name}”.`);
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Category delete failed.";
      setCardErrors((prev) => ({ ...prev, [cat.id]: msg }));
      showToast(msg, true);
    } finally {
      setBusyId("");
    }
  }

  return (
    <main className="space-y-6 pb-16">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 tracking-tight">Categories</h1>
          <p className="text-xs text-stone-500 mt-1">
            Add, rename, hide, or remove your perfume collections. Changes appear live immediately after saving.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/"
            target="_blank"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand hover:underline"
          >
            View live site <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => setCats((items) => [...items, draftCategory(items.length + 1)])}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#6B4226] hover:bg-[#4A2C17] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition"
          >
            <Plus className="h-4 w-4" /> Add Category
          </button>
        </div>
      </header>

      {loading ? (
        <p role="status" className="p-10 text-center text-xs text-stone-500">
          Loading categories…
        </p>
      ) : cats.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-10 text-center text-xs text-stone-500">
          No categories yet. Click <strong>Add Category</strong> to create your first perfume collection.
        </div>
      ) : (
        <div className="space-y-4">
          {cats.map((cat) => {
            const isDraft = cat.id.startsWith("draft-");
            const isBusy = busyId === cat.id;
            const isSaved = savedId === cat.id;
            const err = cardErrors[cat.id];

            return (
              <section
                key={cat.id}
                className="rounded-2xl border border-stone-200 bg-white p-5 shadow-clean space-y-4"
              >
                <div className="grid gap-4 sm:grid-cols-12 items-start">
                  {/* Cover Thumbnail */}
                  <div className="sm:col-span-3 space-y-2">
                    <div className="aspect-[16/10] w-full rounded-xl overflow-hidden bg-stone-100 border border-stone-200 flex items-center justify-center">
                      {cat.posterUrl || cat.imageUrl ? (
                        <img
                          src={cat.posterUrl || cat.imageUrl}
                          alt={cat.name || "Category cover"}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="text-[11px] text-stone-400">No cover photo</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <MediaUploadField
                        label={cat.imageUrl ? "Change Photo" : "Upload Photo"}
                        onUploaded={(media) =>
                          updateCat(cat.id, {
                            imageUrl: media.url,
                            posterUrl: media.posterUrl || media.url,
                            videoUrl: media.videoUrl || "",
                          })
                        }
                      />
                      {cat.imageUrl && (
                        <button
                          type="button"
                          onClick={() => updateCat(cat.id, { imageUrl: "", posterUrl: "", videoUrl: "" })}
                          className="text-[11px] text-red-700 hover:underline"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Essential Fields */}
                  <div className="sm:col-span-9 space-y-3">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <label className="sm:col-span-2 block text-xs font-semibold text-stone-700">
                        Category Name
                        <input
                          className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-normal outline-none focus:border-brand"
                          placeholder="e.g. Oud & Woody"
                          value={cat.name}
                          onChange={(e) => {
                            const nextName = e.target.value;
                            updateCat(
                              cat.id,
                              isDraft && (!cat.slug || cat.slug === slugify(cat.name))
                                ? { name: nextName, slug: slugify(nextName) }
                                : { name: nextName }
                            );
                          }}
                        />
                      </label>

                      <label className="block text-xs font-semibold text-stone-700">
                        Visibility
                        <select
                          className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-normal outline-none focus:border-brand bg-white"
                          value={cat.status}
                          onChange={(e) =>
                            updateCat(cat.id, { status: e.target.value as Cat["status"] })
                          }
                        >
                          <option value="ACTIVE">Visible on site</option>
                          <option value="HIDDEN">Hidden</option>
                          <option value="COMING_SOON">Coming soon</option>
                        </select>
                      </label>
                    </div>

                    <label className="block text-xs font-semibold text-stone-700">
                      Short Description
                      <input
                        className="mt-1 block w-full rounded-lg border border-stone-300 px-3 py-2 text-sm font-normal outline-none focus:border-brand"
                        placeholder="Short one-line description shown on the store"
                        value={cat.description || ""}
                        onChange={(e) => updateCat(cat.id, { description: e.target.value })}
                      />
                    </label>

                    {/* Collapsible Advanced Options */}
                    <details className="text-xs text-stone-500">
                      <summary className="cursor-pointer inline-flex items-center gap-1 font-semibold hover:text-stone-800">
                        More options (URL slug & order) <ChevronDown className="w-3.5 h-3.5" />
                      </summary>
                      <div className="mt-2.5 grid gap-3 sm:grid-cols-2 p-3 rounded-xl bg-stone-50 border border-stone-200/70">
                        <label className="block text-xs font-semibold text-stone-700">
                          URL Slug
                          <input
                            className="mt-1 block w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-mono font-normal outline-none focus:border-brand"
                            value={cat.slug}
                            onChange={(e) => updateCat(cat.id, { slug: slugify(e.target.value) })}
                          />
                        </label>
                        <label className="block text-xs font-semibold text-stone-700">
                          Display Order
                          <input
                            type="number"
                            min={0}
                            className="mt-1 block w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-normal outline-none focus:border-brand"
                            value={cat.displayOrder}
                            onChange={(e) =>
                              updateCat(cat.id, {
                                displayOrder: Math.max(0, Number(e.target.value)),
                              })
                            }
                          />
                        </label>
                      </div>
                    </details>
                  </div>
                </div>

                {/* Inline Error */}
                {err && (
                  <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                    {err}
                  </p>
                )}

                {/* Card Actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-stone-100">
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void save(cat)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 hover:bg-black px-4 py-2 text-xs font-bold text-white transition disabled:opacity-50"
                    >
                      {isBusy ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving…
                        </>
                      ) : (
                        "Save Changes"
                      )}
                    </button>

                    {isSaved && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <Check className="w-4 h-4" /> Saved
                      </span>
                    )}

                    {!isDraft && cat.status === "ACTIVE" && (
                      <Link
                        href={`/shop/${encodeURIComponent(cat.slug)}`}
                        target="_blank"
                        className="text-xs font-semibold text-brand hover:underline ml-1"
                      >
                        Preview ↗
                      </Link>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void remove(cat)}
                    aria-label={`Delete ${cat.name || "category"}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 hover:border-red-300 hover:bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </section>
            );
          })}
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
