import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/auth";
import {
  getAllDeliveryFees,
  updateDeliveryFee,
  invalidateDeliveryCache,
  type DeliveryStateRecord,
} from "@/lib/delivery";
import { NIGERIAN_STATES_DEFAULT } from "@/config/states";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
  }

  try {
    const fees = await getAllDeliveryFees();
    return NextResponse.json({ success: true, fees });
  } catch (error) {
    console.error("Failed to retrieve delivery fees:", error);
    return NextResponse.json(
      { error: "Failed to retrieve delivery fees" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { state, fee, estimatedDays, isActive } = body;

    if (!state) {
      return NextResponse.json({ error: "State name is required" }, { status: 400 });
    }

    const updated = await updateDeliveryFee({
      state,
      fee: typeof fee === "number" ? fee : undefined,
      estimatedDays: typeof estimatedDays === "string" ? estimatedDays : undefined,
      isActive: typeof isActive === "boolean" ? isActive : undefined,
    });

    revalidatePath("/delivery-returns");
    revalidatePath("/cart");
    revalidatePath("/checkout");

    return NextResponse.json({ success: true, fee: updated });
  } catch (error) {
    console.error("Delivery fee update error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to update delivery fee" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { action } = body;

    if (action === "bulk_set_price") {
      const { states, fee } = body;
      if (!Array.isArray(states) || typeof fee !== "number") {
        return NextResponse.json(
          { error: "states array and numeric fee are required" },
          { status: 400 }
        );
      }

      const results = [];
      for (const s of states) {
        const updated = await updateDeliveryFee({ state: s, fee });
        results.push(updated);
      }
      ["/delivery-returns", "/cart", "/checkout"].forEach((path) => revalidatePath(path));
      return NextResponse.json({ success: true, updatedCount: results.length, fees: results });
    }

    if (action === "bulk_toggle_active") {
      const { states, isActive } = body;
      if (!Array.isArray(states) || typeof isActive !== "boolean") {
        return NextResponse.json(
          { error: "states array and boolean isActive are required" },
          { status: 400 }
        );
      }

      const results = [];
      for (const s of states) {
        const updated = await updateDeliveryFee({ state: s, isActive });
        results.push(updated);
      }
      ["/delivery-returns", "/cart", "/checkout"].forEach((path) => revalidatePath(path));
      return NextResponse.json({ success: true, updatedCount: results.length, fees: results });
    }

    if (action === "import_csv") {
      const { csvData } = body;
      if (typeof csvData !== "string" || !csvData.trim()) {
        return NextResponse.json({ error: "CSV data is required" }, { status: 400 });
      }

      const lines = csvData.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const updatedList: DeliveryStateRecord[] = [];
      const errors: string[] = [];

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        // Skip header line if present
        if (i === 0 && (line.toLowerCase().startsWith("state") || line.toLowerCase().startsWith("name"))) {
          continue;
        }

        const parts = line.split(",").map((p) => p.trim());
        const rawState = parts[0];
        const rawFee = Number(parts[1]?.replace(/[^\d.]/g, ""));
        const rawDays = parts[2];

        if (!rawState || isNaN(rawFee)) {
          errors.push(`Line ${i + 1} skipped: invalid format (${line})`);
          continue;
        }

        // Match against valid states
        const match = NIGERIAN_STATES_DEFAULT.find(
          (s) => s.state.toLowerCase() === rawState.toLowerCase()
        );
        const resolvedState = match ? match.state : rawState;

        const updated = await updateDeliveryFee({
          state: resolvedState,
          fee: rawFee,
          estimatedDays: rawDays || undefined,
        });
        updatedList.push(updated);
      }

      invalidateDeliveryCache();
      ["/delivery-returns", "/cart", "/checkout"].forEach((path) => revalidatePath(path));
      return NextResponse.json({
        success: true,
        updatedCount: updatedList.length,
        errors,
        fees: await getAllDeliveryFees(),
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Bulk delivery fee error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to process bulk operation" },
      { status: 500 }
    );
  }
}
