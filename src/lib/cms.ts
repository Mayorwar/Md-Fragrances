import prisma from "./prisma";

export type CMSSection = { id: string; type: string; title: string; headline: string; subtext: string; buttonText: string; buttonLink: string; image: string; videoUrl?: string; background: string; visible: boolean; productSource: string };
export type CMSLink = { id: string; label: string; href: string; visible: boolean; order: number };
export const DEFAULT_SECTIONS: CMSSection[] = [
  { id:"hero", type:"Hero", title:"Hero", headline:"Modern Elegance. Crafted for Distinction.", subtext:"Explore our signature collection of long-lasting fragrances crafted for presence and elegance. Delivered nationwide.", buttonText:"Shop the Collection", buttonLink:"/shop", image:"", videoUrl:"/media/uploads/hero-showcase.mp4", background:"stone-900", visible:true, productSource:"featured" },
  { id:"categories", type:"Category tiles", title:"Collections", headline:"Shop by Department", subtext:"More departments coming soon to MD Store", buttonText:"", buttonLink:"/shop", image:"", background:"white", visible:true, productSource:"" },
  { id:"best", type:"Product grid", title:"Best Sellers", headline:"Best Sellers", subtext:"", buttonText:"View All", buttonLink:"/shop", image:"", background:"white", visible:true, productSource:"featured" },
  { id:"trust", type:"Trust strip", title:"Trust Strip", headline:"", subtext:"", buttonText:"", buttonLink:"", image:"", background:"white", visible:true, productSource:"" },
  { id:"new", type:"Product grid", title:"New Arrivals", headline:"New Arrivals", subtext:"", buttonText:"Explore New", buttonLink:"/shop?sort=newest", image:"", background:"white", visible:true, productSource:"new" }
];
export const DEFAULT_NAV = {
  header: [ ["Shop All","/shop"],["Perfumes","/shop?category=perfumes"],["Our Story","/about"],["Contact","/contact"],["Delivery Info","/delivery-returns"] ].map(([label,href],order)=>({id:`h${order}`,label,href,order,visible:true})),
  footer: [ ["Delivery & Shipping Fees","/delivery-returns"],["Frequently Asked Questions","/faq"],["Contact Customer Care","/contact"],["Privacy Policy","/privacy"],["Terms of Service","/terms"] ].map(([label,href],order)=>({id:`f${order}`,label,href,order,visible:true}))
};
export async function getCMS<T>(key:string, fallback:T):Promise<T> {
  try { const row=await prisma.siteSetting.findUnique({where:{key}}); return row ? row.value as T : fallback; }
  catch (error) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("CMS database unavailable. Check the PostgreSQL service and DATABASE_URL, then retry.", { cause: error });
    }
    return fallback;
  }
}
export const DEFAULT_BRAND = {
  name:"MD Store", logo:"", favicon:"", accent:"#6B4226", font:"Inter",
  palette:{accent:"#6B4226",accentDark:"#4A2C17",accentLight:"#A67B5B",accentSoft:"#F1E7DD",bgPrimary:"#FFFDFA",bgSurface:"#FFFFFF",textMain:"#2B1A10",textMuted:"#7A6657",borderSubtle:"#E8DDD2"},
  glassStyle:"strong",animations:"full",refraction:true,marquee:true,cursorEffects:true,
  marqueeItems:["Complimentary delivery on qualifying orders","Thoughtfully chosen essentials","Order securely through WhatsApp"],
  tabLabels:{home:"Home",shop:"Shop",search:"Search",wishlist:"Wishlist",cart:"Cart"},
};
export const DEFAULT_PAGES: Record<string, any> = {
  about:{title:"About",slug:"about",content:"<h1>Curated Essentials. Uncompromising Standards.</h1><p>MD Store was established in Lagos with a singular commitment: delivering meticulously formulated luxury essentials and lifestyle goods designed to stand the test of time and climate.</p><h2>Formulated for Longevity</h2><p>Our fragrances are balanced for longevity and presence.</p>",published:true,menu:"header"},
  faq:{title:"Frequently Asked Questions",slug:"faq",content:"<h1>Frequently Asked Questions</h1><p>Everything you need to know about purchasing, shipping, and payment.</p>",published:true,menu:"footer",faqs:[{q:"Are MD Store fragrances authentic?",a:"Yes. Our fragrances use premium aromatic oils and are formulated for longevity."},{q:"How do I pay?",a:"Place your order via WhatsApp and pay securely by bank transfer after confirmation."},{q:"How long does delivery take?",a:"Lagos deliveries arrive within 24 to 48 hours. Other destinations typically take 2 to 5 business days."}]},
  "delivery-returns":{title:"Delivery & Returns",slug:"delivery-returns",content:"<h1>Delivery & Returns</h1><p>Nationwide delivery is available across Nigeria. See current delivery estimates and fees below.</p><h2>Returns</h2><p>Unopened, factory-sealed products may be returned within 7 calendar days of receipt.</p>",published:true,menu:"footer"},
  privacy:{title:"Privacy Policy",slug:"privacy",content:"<h1>Privacy Policy</h1><p>We take the privacy of our customers seriously. We collect information needed to fulfill orders and provide customer support.</p><h2>Payment Security</h2><p>We never request or store sensitive card numbers or bank passwords.</p>",published:true,menu:"footer"},
  terms:{title:"Terms of Service",slug:"terms",content:"<h1>Terms of Service</h1><p>By accessing our website or making a purchase, you agree to these terms.</p><h2>Pricing and Availability</h2><p>Prices and availability may change.</p><h2>Governing Law</h2><p>These terms are governed by the laws of the Federal Republic of Nigeria.</p>",published:true,menu:"footer"},
  contact:{title:"Contact",slug:"contact",content:"<h1>Contact Customer Care</h1><p>We're here to help with orders, products, and delivery questions. Contact us by phone, email, or WhatsApp.</p>",published:true,menu:"footer"}
};
