import {NextRequest,NextResponse} from "next/server";
import {z} from "zod";
import {revalidatePath} from "next/cache";
import {getAdminSession} from "@/lib/auth";
import prisma from "@/lib/prisma";
const schema=z.object({categoryId:z.string().optional(),name:z.string().min(1).max(100),slug:z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),description:z.string().max(1000),imageUrl:z.string().max(1000),displayOrder:z.number().int(),status:z.enum(["ACTIVE","COMING_SOON","HIDDEN"])});
export async function GET(){if(!await getAdminSession())return NextResponse.json({error:"Unauthorized"},{status:401});try{return NextResponse.json({categories:await prisma.category.findMany({orderBy:{displayOrder:"asc"}})})}catch(e){return NextResponse.json({error:"Could not load categories"},{status:500})}}
export async function POST(req:NextRequest){if(!await getAdminSession())return NextResponse.json({error:"Unauthorized"},{status:401});try{const parsed=schema.safeParse(await req.json());if(!parsed.success)return NextResponse.json({error:parsed.error.issues[0].message},{status:400});const {categoryId,...data}=parsed.data;const category=categoryId?await prisma.category.update({where:{id:categoryId},data}):await prisma.category.create({data});revalidatePath("/");revalidatePath("/shop");return NextResponse.json({success:true,category})}catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Category save failed"},{status:400})}}
export async function PATCH(req:NextRequest){return POST(req)}
