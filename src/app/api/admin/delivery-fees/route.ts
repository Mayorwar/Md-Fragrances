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
import { z } from "zod";

export const dynamic = "force-dynamic";

const feeUpdate = z.object({
  state: z.string().trim().min(1, "State name is required.").max(80),
  fee: z.number().finite().nonnegative("Delivery fee cannot be negative.").optional(),
  estimatedDays: z.string().trim().max(100, "Estimated delivery time is too long.").optional(),
  isActive: z.boolean().optional(),
}).refine((data) => data.fee !== undefined || data.estimatedDays !== undefined || data.isActive !== undefined, "Change at least one delivery field.");
const bulkRequest = z.discriminatedUnion("action", [
  z.object({ action: z.literal("bulk_set_price"), states: z.array(z.string().trim().min(1).max(80)).min(1).max(37), fee: z.number().finite().nonnegative("Delivery fee cannot be negative.") }),
  z.object({ action: z.literal("bulk_toggle_active"), states: z.array(z.string().trim().min(1).max(80)).min(1).max(37), isActive: z.boolean() }),
  z.object({ action: z.literal("import_csv"), csvData: z.string().trim().min(1).max(500_000) }),
]);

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
    const parsed = feeUpdate.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid delivery fee update." }, { status: 400 });
    const { state, fee, estimatedDays, isActive } = parsed.data;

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
    const parsed = bulkRequest.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid bulk delivery fee update." }, { status: 400 });
    const body = parsed.data;
    const { action } = body;

    if (action === "bulk_set_price") {
      const { states, fee } = body;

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

        if (!rawState || !Number.isFinite(rawFee) || rawFee < 0) {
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
