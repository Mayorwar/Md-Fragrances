import { NextResponse } from "next/server";
import { removeAdminSessionCookie } from "@/lib/auth";

export async function POST() {
  removeAdminSessionCookie();
  return NextResponse.json({ success: true, message: "Logged out" });
}
