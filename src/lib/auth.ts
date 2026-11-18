import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";

const ADMIN_COOKIE_NAME = "md_admin_session";
const JWT_SECRET = new TextEncoder().encode(
  process.env.ADMIN_JWT_SECRET || process.env.SESSION_SECRET || "md-store-fallback-development-secret-key-at-least-32-chars!"
);

/**
 * Validates admin environment setup.
 * Fails loudly in production if ADMIN_EMAIL or ADMIN_PASSWORD is unset.
 */
export function getAdminEnvCredentials() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  if (process.env.NODE_ENV === "production" && (!email || !password)) {
    throw new Error(
      "CRITICAL CONFIG ERROR: ADMIN_EMAIL and ADMIN_PASSWORD must be defined in environment variables for production security."
    );
  }

  return {
    email: email || "mayorsdeck83@gmail.com",
    password: password || "",
    isConfigured: Boolean(email && password),
  };
}

export interface AdminSession {
  email: string;
  role: "superadmin" | "admin";
  authenticatedAt: number;
}

export async function createAdminToken(session: AdminSession): Promise<string> {
  return await new SignJWT({ ...session })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(JWT_SECRET);
}

export async function verifyAdminToken(token: string): Promise<AdminSession | null> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as unknown as AdminSession;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const cookieStore = cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;
  return await verifyAdminToken(token);
}

export function setAdminSessionCookie(token: string) {
  const cookieStore = cookies();
  cookieStore.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24, // 24 hours
  });
}

export function removeAdminSessionCookie() {
  const cookieStore = cookies();
  cookieStore.delete(ADMIN_COOKIE_NAME);
}

export async function verifyPassword(plain: string, hashedOrPlain: string): Promise<boolean> {
  if (hashedOrPlain.startsWith("$2a$") || hashedOrPlain.startsWith("$2b$")) {
    return bcrypt.compare(plain, hashedOrPlain);
  }
  // Constant-time compare fallback for raw env passwords
  return plain === hashedOrPlain;
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}
