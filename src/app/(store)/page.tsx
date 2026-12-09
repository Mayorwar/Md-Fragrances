import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Flame, MessageSquare, Sparkles } from "lucide-react";
import { ProductCard } from "@/components/storefront/ProductCard";
import { TrustStrip } from "@/components/storefront/TrustStrip";
import { getCategories, getFeaturedProducts, getNewArrivals, getProducts } from "@/lib/data";
import { getCMS, DEFAULT_BRAND, DEFAULT_SECTIONS } from "@/lib/cms";
import { getSiteSettings } from "@/lib/settings";
import { generateGeneralWhatsAppUrl } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [categories, featured, newArrivals, sections, settings, brand] = await Promise.all([
    getCategories(false),
    getFeaturedProducts(8),
    getNewArrivals(8),
    getCMS("cms_homepage", DEFAULT_SECTIONS),
    getSiteSettings(),
    getCMS("cms_brand", DEFAULT_BRAND),
  ]);

  const effectiveSettings = {
    ...settings,
    brandName: brand?.name || settings.brandName,
  };

  const categoryGrids = await Promise.all(
    sections
      .filter((s) => s.type === "Product grid" && s.productSource.startsWith("category:"))
      .map(
        async (s) =>
          [
            s.id,
            (await getProducts({ categorySlug: s.productSource.slice(9), limit: 4 })).products,
          ] as const
      )
  );
  const categoryProducts = Object.fromEntries(categoryGrids);

  return (
    <div className="space-y-14 sm:space-y-20 pb-20">
      {sections
        .filter((s) => s.visible)
        .map((s) => {
          if (s.type === "Hero") {
            return (
              <section
                key={s.id}
                className="relative bg-gradient-to-br from-[#1D110A] via-[#2B1A10] to-[#4A2C17] text-white overflow-hidden border-b border-white/10"
              >
                {/* Warm Ambient Coconut Glow */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-24 left-1/4 w-96 h-96 rounded-full bg-[#A67B5B]/25 blur-3xl"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-24 right-1/6 w-96 h-96 rounded-full bg-[#6B4226]/35 blur-3xl"
                />

                <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-10">
                  {s.videoUrl || (s.image && /\.gif(\?|$)/i.test(s.image)) ? (
                    /* Compact Rectangular Video / GIF Showcase + Liquid Glass Copy */
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-center">
                      {/* Sleek Rectangular Liquid Glass Video / GIF Frame */}
                      <div className="order-1 lg:order-2 lg:col-span-6 w-full max-w-xl mx-auto lg:max-w-none">
                        <div className="liquid-glass-dark rounded-2xl p-1.5 sm:p-2 shadow-xl">
                          <div className="relative aspect-[16/9] max-h-[220px] sm:max-h-[260px] lg:max-h-[290px] w-full rounded-xl overflow-hidden bg-[#1D110A]">
                            {s.videoUrl ? (
                              <video
                                src={s.videoUrl}
                                poster={s.image || undefined}
                                muted
                                loop
                                playsInline
                                autoPlay
                                preload="auto"
                                aria-label={`${effectiveSettings.brandName} signature fragrance film`}
                                className="h-full w-full object-cover object-center"
                              />
                            ) : (
                              <img
                                src={s.image}
                                alt={`${effectiveSettings.brandName} signature fragrance showcase`}
                                className="h-full w-full object-cover object-center"
                              />
                            )}
                            <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/15 rounded-xl" />
                            <div className="pointer-events-none absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1D110A]/55 backdrop-blur-md border border-white/20 text-[10px] font-bold uppercase tracking-[0.14em] text-brand-100">
                              <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-pulse" />
                              Signature Film
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Liquid Glass Editorial Copy */}
                      <div className="order-2 lg:order-1 lg:col-span-6">
                        <div className="liquid-glass-dark rounded-2xl p-5 sm:p-7 space-y-4">
                          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 border border-white/20 backdrop-blur-md rounded-full text-[11px] font-semibold text-brand-100">
                            <Sparkles className="w-3.5 h-3.5 text-brand-500" />
                            <span>Fine Perfumery · Signature Extraits</span>
                          </div>

                          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white leading-[1.1]">
                            {s.headline}
                          </h1>

                          <p className="text-xs sm:text-sm text-stone-200/90 leading-relaxed">
                            {s.subtext}
                          </p>

                          <div className="flex flex-wrap items-center gap-2.5 pt-1">
                            <Link
                              href={s.buttonLink || "/shop"}
                              className="px-5 py-2.5 liquid-glass-button text-white text-xs sm:text-sm font-semibold rounded-full inline-flex items-center gap-2 transition"
                            >
                              {s.buttonText || "Shop Collection"}
                              <ArrowRight className="w-4 h-4" />
                            </Link>
                            <a
                              href={generateGeneralWhatsAppUrl(effectiveSettings)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-4 py-2.5 bg-white/12 hover:bg-white/22 backdrop-blur-md text-white text-xs sm:text-sm font-semibold rounded-full border border-white/25 inline-flex items-center gap-2 transition"
                            >
                              <MessageSquare className="w-4 h-4" />
                              Order via WhatsApp
                            </a>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* Image / Gradient Hero Fallback */
                    <div className="relative py-6 sm:py-10">
                      {s.image && (
                        <div className="absolute inset-0 -mx-8 rounded-3xl overflow-hidden">
                          <Image
                            src={s.image}
                            alt={`${effectiveSettings.brandName} fragrance collection`}
                            fill
                            priority
                            className="object-cover object-center opacity-50"
                            sizes="100vw"
                          />
                          <div className="absolute inset-0 bg-gradient-to-r from-[#1D110A]/85 via-[#2B1A10]/60 to-transparent" />
                        </div>
                      )}
                      <div className="relative max-w-xl liquid-glass-dark rounded-3xl p-6 sm:p-9 space-y-5">
                        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-white/10 border border-white/20 backdrop-blur-md rounded-full text-[11px] font-semibold text-brand-100">
                          <Sparkles className="w-3.5 h-3.5 text-brand-500" />
                          <span>Fine Perfumery · Signature Extraits</span>
                        </div>
                        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.08]">
                          {s.headline}
                        </h1>
                        <p className="text-sm sm:text-base text-stone-200/90 leading-relaxed">
                          {s.subtext}
                        </p>
                        <div className="flex flex-wrap items-center gap-3 pt-1">
                          <Link
                            href={s.buttonLink || "/shop"}
                            className="px-6 py-3 liquid-glass-button text-white text-xs sm:text-sm font-semibold rounded-full inline-flex items-center gap-2 transition"
                          >
                            {s.buttonText || "Shop Collection"}
                            <ArrowRight className="w-4 h-4" />
                          </Link>
                          <a
                            href={generateGeneralWhatsAppUrl(effectiveSettings)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-5 py-3 bg-white/12 hover:bg-white/22 backdrop-blur-md text-white text-xs sm:text-sm font-semibold rounded-full border border-white/25 inline-flex items-center gap-2 transition"
                          >
                            <MessageSquare className="w-4 h-4" />
                            Order via WhatsApp
                          </a>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            );
          }

          if (s.type === "Category tiles") {
            return (
              <section key={s.id} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-stone-200/70">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">
                      Collections
                    </span>
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900 mt-1 tracking-tight">
                      {s.headline || "Explore Fragrance Families"}
                    </h2>
                    {s.subtext && (
                      <p className="text-xs sm:text-sm text-stone-500 mt-1.5">{s.subtext}</p>
                    )}
                  </div>
                  <Link
                    href="/shop"
                    className="self-start sm:self-auto px-4 py-2 rounded-full liquid-glass-pill text-xs font-semibold text-stone-800 hover:text-brand inline-flex items-center gap-1.5 transition"
                  >
                    Browse All <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
                  {categories.map((c) => (
                    <Link
                      key={c.id}
                      href={`/shop/${encodeURIComponent(c.slug)}`}
                      className="group relative aspect-[16/10] rounded-3xl overflow-hidden liquid-glass-card block"
                    >
                      {c.imageUrl || c.posterUrl ? (
                        <Image
                          src={c.posterUrl || c.imageUrl}
                          alt={c.name}
                          fill
                          sizes="(max-width: 768px) 100vw, 33vw"
                          className="object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                        />
                      ) : (
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_25%,rgba(166,123,91,0.45),transparent_55%),linear-gradient(135deg,#2B1A10_0%,#4A2C17_55%,#6B4226_100%)]" />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-[#1D110A]/80 via-[#1D110A]/20 to-transparent" />
                      <div className="absolute inset-x-3.5 bottom-3.5 liquid-glass-dark rounded-2xl px-4 py-3.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="text-base sm:text-lg font-bold text-white truncate">
                            {c.name}
                          </h3>
                          {c.description && (
                            <p className="text-xs text-stone-200/85 mt-0.5 line-clamp-1">
                              {c.description}
                            </p>
                          )}
                        </div>
                        <span className="w-8 h-8 rounded-full bg-white/15 border border-white/25 flex items-center justify-center flex-shrink-0 group-hover:bg-[#6B4226] transition">
                          <ArrowRight className="w-4 h-4 text-white" />
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            );
          }

          if (s.type === "Product grid") {
            const items =
              s.productSource === "new"
                ? newArrivals
                : s.productSource.startsWith("category:")
                ? categoryProducts[s.id] || []
                : featured;

            return (
              <section key={s.id} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between items-center mb-8 pb-4 border-b border-stone-200/70">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl liquid-glass-subtle text-brand">
                      {s.productSource === "new" ? (
                        <Sparkles className="w-4 h-4" />
                      ) : (
                        <Flame className="w-4 h-4" />
                      )}
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight">
                      {s.headline}
                    </h2>
                  </div>
                  <Link
                    href={s.buttonLink || "/shop"}
                    className="px-4 py-2 rounded-full liquid-glass-pill text-xs font-semibold text-stone-800 hover:text-brand inline-flex items-center gap-1.5 transition"
                  >
                    {s.buttonText || "View All"}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                  {items.length ? (
                    items.slice(0, 4).map((p) => <ProductCard key={p.id} product={p} />)
                  ) : (
                    <div className="col-span-full py-12 px-6 text-center liquid-glass rounded-3xl">
                      <p className="text-sm font-medium text-stone-600">
                        Our signature fragrance lineup is being prepared. Check back soon or chat with our scent concierge on WhatsApp.
                      </p>
                    </div>
                  )}
                </div>
              </section>
            );
          }

          if (s.type === "Trust strip") {
            return <TrustStrip key={s.id} />;
          }

          if (s.type === "Announcement bar") {
            return (
              <div key={s.id} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="liquid-glass-dark rounded-2xl text-center py-3.5 px-5 text-sm font-medium">
                  {s.headline || s.subtext}
                </div>
              </div>
            );
          }

          if (s.type === "Image banner") {
            return (
              <section key={s.id} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="relative min-h-72 rounded-3xl overflow-hidden flex items-center text-white shadow-elevated">
                  {s.videoUrl ? (
                    <video
                      src={s.videoUrl}
                      poster={s.image || "/placeholder.svg"}
                      muted
                      loop
                      playsInline
                      autoPlay
                      preload="metadata"
                      aria-label={`${effectiveSettings.brandName} banner video`}
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  ) : s.image ? (
                    <Image src={s.image} alt={s.headline || ""} fill className="object-cover" />
                  ) : (
                    <div className="absolute inset-0 bg-gradient-to-r from-[#2B1A10] to-[#6B4226]" />
                  )}
                  <div className="absolute inset-0 bg-[#2B1A10]/50" />
                  <div className="relative w-full p-6 sm:p-12">
                    <div className="max-w-xl liquid-glass-dark rounded-2xl p-6 sm:p-8 space-y-3">
                      <h2 className="text-2xl sm:text-3xl font-extrabold">{s.headline}</h2>
                      {s.subtext && <p className="text-sm text-stone-200">{s.subtext}</p>}
                      {s.buttonText && (
                        <Link
                          className="inline-flex items-center gap-2 px-5 py-2.5 liquid-glass-button rounded-full text-xs font-semibold text-white mt-2"
                          href={s.buttonLink || "/shop"}
                        >
                          {s.buttonText} <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </section>
            );
          }

          return (
            <section key={s.id} className="max-w-4xl mx-auto px-4 sm:px-6">
              <div className="liquid-glass rounded-3xl p-7 sm:p-10 space-y-3">
                <h2 className="text-2xl font-extrabold text-stone-900">{s.headline}</h2>
                {s.subtext && <p className="text-sm text-stone-600 leading-relaxed">{s.subtext}</p>}
                {s.buttonText && (
                  <Link
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline pt-1"
                    href={s.buttonLink || "/shop"}
                  >
                    {s.buttonText} <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            </section>
          );
        })}
    </div>
  );
}
