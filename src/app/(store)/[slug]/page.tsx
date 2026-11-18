import {notFound} from "next/navigation";
import {CMSPage} from "@/components/storefront/CMSPage";
export const dynamic="force-dynamic";
export default async function CustomPage({params}:{params:{slug:string}}){const page=await CMSPage({slug:params.slug});if(!page)notFound();return page;}
