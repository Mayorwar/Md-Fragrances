import { PrismaClient } from "@prisma/client";

declare global {
  // eslint-disable-next-line no-var
  var globalPrisma: PrismaClient | undefined;
}

/**
 * Ensures Supabase / PgBouncer connection strings include required flags
 * (`pgbouncer=true` on port 6543, `sslmode=require` for Supabase hosts)
 * so Prisma works reliably in serverless environments like Vercel.
 */
export function normalizeDatabaseUrl(rawUrl?: string): string | undefined {
  if (!rawUrl) return undefined;
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    const isSupabase =
      host.includes("supabase.co") || host.includes("supabase.com");
    const isTransactionPooler =
      parsed.port === "6543" ||
      (host.includes("pooler.supabase.com") && parsed.port !== "5432");

    if (isTransactionPooler && !parsed.searchParams.has("pgbouncer")) {
      parsed.searchParams.set("pgbouncer", "true");
    }
    if (isSupabase && !parsed.searchParams.has("sslmode")) {
      parsed.searchParams.set("sslmode", "require");
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

function createPrismaClient() {
  const datasourceUrl = normalizeDatabaseUrl(process.env.DATABASE_URL);
  return new PrismaClient({
    ...(datasourceUrl ? { datasourceUrl } : {}),
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

export const prisma = global.globalPrisma || createPrismaClient();
global.globalPrisma = prisma;

export default prisma;
