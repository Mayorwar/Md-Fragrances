import { NextRequest, NextResponse } from "next/server";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { getAdminSession } from "@/lib/auth";
import { uploadToCloudinary } from "@/lib/cloudinary";

export const runtime = "nodejs";
const MAX_BYTES=10*1024*1024;
const allowed=new Set(["image/jpeg","image/png","image/webp"]);
export async function POST(req:NextRequest){if(!await getAdminSession())return NextResponse.json({error:"Unauthorized access"},{status:401});try{const form=await req.formData();const file=form.get("file");if(!file||typeof file==="string")return NextResponse.json({error:"Choose a JPG, PNG, or WebP image."},{status:400});if(!allowed.has(file.type))return NextResponse.json({error:"Only JPG, PNG, and WebP images are allowed."},{status:400});if(file.size>MAX_BYTES)return NextResponse.json({error:"Image exceeds the 10 MB upload limit."},{status:400});const input=Buffer.from(await file.arrayBuffer());const output=await sharp(input,{limitInputPixels:40000000}).rotate().resize({width:1600,height:1600,fit:"inside",withoutEnlargement:true}).webp({quality:82}).toBuffer();const cloud=Boolean(process.env.CLOUDINARY_CLOUD_NAME&&process.env.CLOUDINARY_API_KEY&&process.env.CLOUDINARY_API_SECRET);if(cloud){const up=await uploadToCloudinary(`data:image/webp;base64,${output.toString("base64")}`,"md-store");return NextResponse.json({success:true,url:up.url,publicId:up.publicId,width:up.width,height:up.height});}const dir=path.join(process.cwd(),"public","uploads");await mkdir(dir,{recursive:true});const filename=`${randomUUID()}.webp`;await writeFile(path.join(dir,filename),output,{flag:"wx"});return NextResponse.json({success:true,url:`/uploads/${filename}`,width:1600});}catch(error){console.error("Upload API error:",error);return NextResponse.json({error:error instanceof Error?error.message:"Image processing or upload failed"},{status:500});}}
