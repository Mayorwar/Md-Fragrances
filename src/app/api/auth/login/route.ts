import { NextRequest, NextResponse } from "next/server";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import {
  getAdminEnvCredentials,
  createAdminToken,
  setAdminSessionCookie,
  verifyPassword,
} from "@/lib/auth";

export async function POST(req: NextRequest) {
  // 1. Rate limit: 5 login attempts per 15 minutes per IP
  const clientIp = getClientIp(req);
  const rateLimitResult = rateLimit(`admin-login:${clientIp}`, {
    limit: 5,
    windowMs: 15 * 60 * 1000,
  });

  if (!rateLimitResult.success) {
    return NextResponse.json(
      {
        error: "Too many failed login attempts. Please wait 15 minutes before trying again.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": Math.ceil((rateLimitResult.reset - Date.now()) / 1000).toString(),
        },
      }
    );
  }

  try {
    const { email, password } = await req.json();

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    // 2. Load admin credentials strictly from .env (fails loudly if unset in production)
    const envCreds = getAdminEnvCredentials();

    if (!envCreds.isConfigured && process.env.NODE_ENV === "production") {
      return NextResponse.json(
        { error: "Server error: Admin credentials are not configured in environment variables." },
        { status: 500 }
      );
    }

    // Match credentials
    const isEmailValid = email.toLowerCase().trim() === envCreds.email.toLowerCase().trim();
    const isPasswordValid = await verifyPassword(password, envCreds.password);

    if (!isEmailValid || !isPasswordValid) {
      return NextResponse.json(
        { error: "Invalid admin email or password" },
        { status: 401 }
      );
    }

    // 3. Issue signed JWT session
    const token = await createAdminToken({
      email: envCreds.email,
      role: "superadmin",
      authenticatedAt: Date.now(),
    });

    const isHttps =
      req.headers.get("x-forwarded-proto") === "https" ||
      req.nextUrl.protocol === "https:";
    setAdminSessionCookie(token, isHttps);

    return NextResponse.json({
      success: true,
      message: "Admin authenticated successfully",
    });
  } catch (error) {
    console.error("Admin login error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Authentication error" },
      { status: 500 }
    );
  }
}
