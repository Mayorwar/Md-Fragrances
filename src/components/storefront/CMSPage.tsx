import { getCMS } from "@/lib/cms";

export async function CMSPage({ slug }: { slug: string }) {
  const pages = await getCMS<Record<string, any>>("cms_pages", {});
  const p = pages[slug];
  if (!p?.published) return null;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <article className="liquid-glass rounded-3xl p-7 sm:p-10 cms-prose">
        {slug === "faq" && p.faqs?.length ? (
          <>
            <div dangerouslySetInnerHTML={{ __html: p.content }} />
            <div className="not-prose space-y-3.5 mt-8">
              {p.faqs.map((f: any, i: number) => (
                <section key={i} className="p-5 liquid-glass-subtle rounded-2xl">
                  <h2 className="text-sm font-bold text-stone-900">{f.q}</h2>
                  <div
                    className="text-xs text-stone-600 mt-2 leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: f.a }}
                  />
                </section>
              ))}
            </div>
          </>
        ) : (
          <div dangerouslySetInnerHTML={{ __html: p.content }} />
        )}
      </article>
    </div>
  );
}
