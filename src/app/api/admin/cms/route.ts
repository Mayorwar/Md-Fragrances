import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { DEFAULT_BRAND, DEFAULT_NAV, DEFAULT_SECTIONS, DEFAULT_PAGES, getCMS } from "@/lib/cms";

const keys = ["homepage", "navigation", "brand", "pages"] as const;
const link = z.object({id:z.string(),label:z.string().min(1).max(80),href:z.string().min(1).max(300),visible:z.boolean(),order:z.number().int()});
const section = z.object({id:z.string(),type:z.enum(["Hero","Announcement bar","Category tiles","Product grid","Trust strip","Image banner","Rich text block"]),title:z.string().max(100),headline:z.string().max(200),subtext:z.string().max(1000),buttonText:z.string().max(80),buttonLink:z.string().max(300),image:z.string().max(1000),background:z.string().max(100),visible:z.boolean(),productSource:z.string().max(100)});
function safeHtml(input:string) {
  const allowed = new Set(["p","br","strong","b","em","i","u","s","h1","h2","h3","h4","h5","h6","ul","ol","li","blockquote","a","img","hr"]);
  const decodeScheme = (value:string) => value.replace(/&#(x[\da-f]+|\d+);?|&colon;|&tab;|&newline;/gi, token => {
    if (token.toLowerCase()==="&colon;") return ":";
    if (token.toLowerCase()==="&tab;") return "\t";
    if (token.toLowerCase()==="&newline;") return "\n";
    const raw=token.slice(2).replace(/;$/,""); const code=raw[0]?.toLowerCase()==="x"?parseInt(raw.slice(1),16):parseInt(raw,10);
    return Number.isFinite(code)?String.fromCodePoint(code):token;
  }).replace(/[\u0000-\u0020]+/g,"");
  return input.replace(/<(script|style|iframe|object|embed|svg|math)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<\/?([a-z0-9]+)\b([^>]*)>/gi,(whole,rawName:string,rawAttrs:string)=>{
      const tag=rawName.toLowerCase(); if(!allowed.has(tag))return "";
      if(whole.startsWith("</"))return `</${tag}>`;
      const attrs:string[]=[]; const allowedAttrs=tag==="a"?["href","title","target"]:tag==="img"?["src","alt","title"]:[];
      rawAttrs.replace(/([a-zA-Z-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g,(_:string,name:string,double:string,single:string,unquoted:string)=>{
        const attr=name.toLowerCase(); if(!allowedAttrs.includes(attr))return "";
        const raw=double??single??unquoted??""; const value=raw.replace(/[<>"']/g,"");
        if(attr==="href"||attr==="src") { const normalized=decodeScheme(value); if(!/^(https?:|mailto:|tel:|\/|#)/i.test(normalized))return ""; }
        if(attr==="target"&&value!=="_blank")return "";
        attrs.push(`${attr}="${value}"`); return "";
      });
      if(tag==="a"&&attrs.some(x=>x==='target="_blank"'))attrs.push('rel="noopener noreferrer"');
      return `<${tag}${attrs.length?` ${attrs.join(" ")}`:""}${tag==="img"||tag==="br"||tag==="hr"?" /":""}>`;
    });
}
const payloads = {
 homepage: z.array(section).max(30),
 navigation: z.object({header:z.array(link).max(40),footer:z.array(link).max(60)}),
 brand: z.object({name:z.string().min(1).max(100),logo:z.string().max(1000),favicon:z.string().max(1000),accent:z.string().regex(/^#[0-9a-fA-F]{6}$/),font:z.enum(["Inter","Plus Jakarta Sans"])}),
 pages: z.record(z.object({title:z.string().min(1).max(160),slug:z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),content:z.string().max(50000),published:z.boolean(),menu:z.enum(["none","header","footer"]),faqs:z.array(z.object({q:z.string().max(300),a:z.string().max(3000)})).optional()}))
};
export async function GET(){ if(!await getAdminSession()) return NextResponse.json({error:"Unauthorized"},{status:401});
 try { const [homepage,navigation,brand,pages]=await Promise.all([getCMS("cms_homepage",DEFAULT_SECTIONS),getCMS("cms_navigation",DEFAULT_NAV),getCMS("cms_brand",DEFAULT_BRAND),getCMS("cms_pages",DEFAULT_PAGES)]); return NextResponse.json({homepage,navigation,brand,pages}); }
 catch { return NextResponse.json({error:"CMS database unavailable. Check PostgreSQL and DATABASE_URL."},{status:503}); } }
export async function PUT(req:NextRequest){ if(!await getAdminSession()) return NextResponse.json({error:"Unauthorized"},{status:401});
 try { const body=await req.json(); const parsed=z.object({key:z.enum(keys),value:z.unknown()}).safeParse(body); if(!parsed.success)return NextResponse.json({error:"Invalid request"},{status:400});
   const key=parsed.data.key; const check=payloads[key].safeParse(parsed.data.value); if(!check.success)return NextResponse.json({error:check.error.issues[0]?.message||"Invalid content"},{status:400});
   let value:any=check.data; if(key==="pages") { const entries=Object.entries(value); const slugs=entries.map(([slug,p]:any)=>p.slug||slug); if(new Set(slugs).size!==slugs.length)return NextResponse.json({error:"Page URL slugs must be unique"},{status:400}); for(const [slug,p] of entries as [string,any][]) if(p.slug!==slug)return NextResponse.json({error:"Page key must match its URL slug"},{status:400}); value=Object.fromEntries(entries.map(([slug,p]:any)=>[slug,{...p,content:safeHtml(p.content),faqs:p.faqs?.map((f:any)=>({...f,a:safeHtml(f.a)}))}])); }
   await prisma.siteSetting.upsert({where:{key:`cms_${key}`},update:{value},create:{key:`cms_${key}`,value}});
   revalidatePath("/","layout"); revalidatePath("/[slug]","page");
   return NextResponse.json({success:true,value});
 } catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Save failed"},{status:500});} }
