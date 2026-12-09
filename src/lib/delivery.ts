import prisma from "@/lib/prisma";
import { NIGERIAN_STATES_DEFAULT, type NigerianStateDelivery } from "@/config/states";
import { getSiteSettings } from "@/lib/settings";

export interface DeliveryStateRecord {
  id?: string;
  state: string;
  zone: string;
  fee: number;
  estimatedDays: string;
  isActive: boolean;
}

// In-memory cache for live delivery fees
let liveDeliveryCache: DeliveryStateRecord[] | null = null;

/**
 * Retrieves all delivery rates for all 36 states + FCT (including active and inactive)
 */
export async function getAllDeliveryFees(): Promise<DeliveryStateRecord[]> {
  try {
    const rows = await prisma.deliveryFee.findMany({
      orderBy: { state: "asc" },
    });

    if (rows && rows.length > 0) {
      liveDeliveryCache = rows.map((r) => ({
        id: r.id,
        state: r.state,
        zone: r.zone,
        fee: r.fee,
        estimatedDays: r.estimatedDays,
        isActive: r.isActive ?? true,
      }));
      return liveDeliveryCache;
    }

    if (process.env.NODE_ENV === "production") throw new Error("No delivery fee records are available in PostgreSQL.");

    // If table is empty, seed with defaults
    const seeded = NIGERIAN_STATES_DEFAULT.map((s) => ({
      state: s.state,
      zone: s.zone,
      fee: s.fee,
      estimatedDays: s.estimatedDays,
      isActive: true,
    }));

    liveDeliveryCache = seeded;
    return seeded;
  } catch (err) {
    if (process.env.NODE_ENV === "production") throw new Error("Delivery fee database unavailable.", { cause: err });
    console.warn("getAllDeliveryFees fallback:", err instanceof Error ? err.message : err);
    return (
      liveDeliveryCache ||
      NIGERIAN_STATES_DEFAULT.map((s) => ({
        state: s.state,
        zone: s.zone,
        fee: s.fee,
        estimatedDays: s.estimatedDays,
        isActive: true,
      }))
    );
  }
}

/**
 * Retrieves only active states for storefront checkout dropdown
 */
export async function getActiveDeliveryFees(): Promise<DeliveryStateRecord[]> {
  const all = await getAllDeliveryFees();
  return all.filter((s) => s.isActive);
}

/**
 * Server calculation for order checkout:
 * - Validates selected state against active states
 * - Applies free delivery threshold if enabled
 * - Applies self-pickup fee if chosen and enabled
 */
export async function calculateLiveOrderDeliveryFee(params: {
  state: string;
  subtotal: number;
  isPickup?: boolean;
}): Promise<{
  fee: number;
  isFree: boolean;
  isPickup: boolean;
  estimatedDays: string;
}> {
  const settings = await getSiteSettings();

  // Check if pickup is selected and allowed
  if (params.isPickup && settings.enablePickup) {
    return {
      fee: settings.pickupFee || 0,
      isFree: (settings.pickupFee || 0) === 0,
      isPickup: true,
      estimatedDays: "Ready for pickup in 24 hours",
    };
  }

  // Check if eligible for free delivery
  if (settings.enableFreeDelivery && params.subtotal >= settings.freeDeliveryThreshold) {
    return {
      fee: 0,
      isFree: true,
      isPickup: false,
      estimatedDays: "2-4 business days",
    };
  }

  // Find fee in DB
  const allFees = await getAllDeliveryFees();
  const match = allFees.find(
    (item) => item.state.toLowerCase() === params.state.trim().toLowerCase()
  );

  if (!match) {
    if (process.env.NODE_ENV === "production") throw new Error(`No active delivery fee is configured for ${params.state}.`);
    return {
      fee: 4500,
      isFree: false,
      isPickup: false,
      estimatedDays: "2-4 business days",
    };
  }

  if (!match.isActive) {
    throw new Error(`Delivery to ${match.state} is currently unavailable. Please choose another state or self-pickup.`);
  }

  return {
    fee: match.fee,
    isFree: false,
    isPickup: false,
    estimatedDays: match.estimatedDays,
  };
}

/**
 * Update single delivery fee record
 */
export async function updateDeliveryFee(record: {
  state: string;
  fee?: number;
  estimatedDays?: string;
  isActive?: boolean;
}): Promise<DeliveryStateRecord> {
  const { state, fee, estimatedDays, isActive } = record;

  const defaultZone =
    NIGERIAN_STATES_DEFAULT.find((s) => s.state.toLowerCase() === state.toLowerCase())?.zone ||
    "Standard Zone";

  try {
    const updated = await prisma.deliveryFee.upsert({
      where: { state },
      update: {
        ...(typeof fee === "number" ? { fee } : {}),
        ...(estimatedDays ? { estimatedDays } : {}),
        ...(typeof isActive === "boolean" ? { isActive } : {}),
      },
      create: {
        state,
        zone: defaultZone,
        fee: typeof fee === "number" ? fee : 4500,
        estimatedDays: estimatedDays || "2-4 business days",
        isActive: typeof isActive === "boolean" ? isActive : true,
      },
    });

    const mapped: DeliveryStateRecord = {
      id: updated.id,
      state: updated.state,
      zone: updated.zone,
      fee: updated.fee,
      estimatedDays: updated.estimatedDays,
      isActive: updated.isActive ?? true,
    };

    // Update in-memory cache
    if (liveDeliveryCache) {
      liveDeliveryCache = liveDeliveryCache.map((item) =>
        item.state.toLowerCase() === state.toLowerCase() ? mapped : item
      );
    }

    return mapped;
  } catch (err) {
    if (process.env.NODE_ENV === "production") throw new Error("Delivery fee update failed because PostgreSQL is unavailable.", { cause: err });
    console.warn("updateDeliveryFee in-memory fallback:", err);
    const existing = liveDeliveryCache?.find((i) => i.state.toLowerCase() === state.toLowerCase());
    const mapped: DeliveryStateRecord = {
      state,
      zone: existing?.zone || defaultZone,
      fee: typeof fee === "number" ? fee : existing?.fee || 4500,
      estimatedDays: estimatedDays || existing?.estimatedDays || "2-4 business days",
      isActive: typeof isActive === "boolean" ? isActive : existing?.isActive ?? true,
    };
    if (liveDeliveryCache) {
      liveDeliveryCache = liveDeliveryCache.map((item) =>
        item.state.toLowerCase() === state.toLowerCase() ? mapped : item
      );
    }
    return mapped;
  }
}

/**
 * Invalidate cached delivery fees
 */
export function invalidateDeliveryCache() {
  liveDeliveryCache = null;
}
