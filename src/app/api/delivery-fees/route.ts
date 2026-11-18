import { NextResponse } from "next/server";
import { getActiveDeliveryFees } from "@/lib/delivery";
import { getSiteSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [fees, settings] = await Promise.all([
      getActiveDeliveryFees(),
      getSiteSettings(),
    ]);

    return NextResponse.json({
      success: true,
      fees,
      settings: {
        enableFreeDelivery: settings.enableFreeDelivery,
        freeDeliveryThreshold: settings.freeDeliveryThreshold,
        enablePickup: settings.enablePickup,
        pickupAddress: settings.pickupAddress,
        pickupFee: settings.pickupFee,
      },
    });
  } catch (error) {
    console.error("Error fetching live delivery fees:", error);
    return NextResponse.json(
      { error: process.env.NODE_ENV === "production" ? "Production database unavailable. Check PostgreSQL and DATABASE_URL." : "Failed to load delivery rates" },
      { status: process.env.NODE_ENV === "production" ? 503 : 500 }
    );
  }
}
