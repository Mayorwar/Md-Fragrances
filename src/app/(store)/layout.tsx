import React from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { getSiteSettings } from "@/lib/settings";
import { getCMS, DEFAULT_NAV, DEFAULT_PAGES } from "@/lib/cms";

export default async function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [settings, navigation, brand, pages] = await Promise.all([getSiteSettings(), getCMS("cms_navigation", DEFAULT_NAV), getCMS("cms_brand", {name:"MD Store",logo:"",favicon:"",accent:"#6B4226",font:"Inter"}), getCMS("cms_pages", DEFAULT_PAGES)]);
  const headerPages = Object.entries(pages).filter(([,page]:any)=>page.published&&page.menu==="header").map(([slug,page]:any,index)=>({id:`page-${slug}`,label:page.title,href:`/${slug}`,visible:true,order:100+index}));
  const footerPages = Object.entries(pages).filter(([,page]:any)=>page.published&&page.menu==="footer").map(([slug,page]:any,index)=>({id:`page-${slug}`,label:page.title,href:`/${slug}`,visible:true,order:100+index}));
  const headerLinks=[...navigation.header.filter(x=>x.visible).sort((a,b)=>a.order-b.order),...headerPages];

  return (
    <>
      <Header settings={{...settings,brandName:brand.name}} navigation={headerLinks} logo={brand.logo} />
      <main className="flex-1">{children}</main>
      <Footer settings={settings} navigation={[...navigation.footer.filter(x=>x.visible).sort((a,b)=>a.order-b.order),...footerPages]} />
    </>
  );
}
