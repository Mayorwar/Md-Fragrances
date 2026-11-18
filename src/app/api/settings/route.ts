import { NextResponse } from "next/server";
import { getSiteSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const settings = await getSiteSettings();
    return NextResponse.json({ success: true, settings });
  } catch (error) {
    console.error("Error fetching site settings:", error);
    return NextResponse.json(
      { error: process.env.NODE_ENV === "production" ? "Production database unavailable. Check PostgreSQL and DATABASE_URL." : "Failed to load site settings" },
      { status: process.env.NODE_ENV === "production" ? 503 : 500 }
    );
  }
}
