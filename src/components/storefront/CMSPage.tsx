import { getCMS } from "@/lib/cms";
export async function CMSPage({slug}:{slug:string}){
 const pages=await getCMS<Record<string,any>>("cms_pages",{}); const p=pages[slug];
 if(!p?.published)return null;
 return <article className="prose prose-stone max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14">{slug==="faq"&&p.faqs?.length?<><div dangerouslySetInnerHTML={{__html:p.content}}/><div className="not-prose space-y-4">{p.faqs.map((f:any,i:number)=><section key={i} className="p-5 bg-white rounded-lg border border-stone-200"><h2 className="text-sm font-bold">{f.q}</h2><div className="text-xs text-stone-600 mt-2" dangerouslySetInnerHTML={{__html:f.a}}/></section>)}</div></>:<div dangerouslySetInnerHTML={{__html:p.content}}/>}</article>;
}
