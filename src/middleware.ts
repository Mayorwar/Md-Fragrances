import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const ADMIN_COOKIE_NAME = "md_admin_session";
const JWT_SECRET = new TextEncoder().encode(
  process.env.ADMIN_JWT_SECRET ||
    process.env.SESSION_SECRET ||
    "md-store-fallback-development-secret-key-at-least-32-chars!"
);

async function isValidAdminToken(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  try {
    await jwtVerify(token, JWT_SECRET);
    return true;
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // 1. Canonical route redirects for clean perfume storefront URLs
  if (pathname === "/products" || pathname === "/collections") {
    return NextResponse.redirect(new URL(`/shop${search}`, request.url), 308);
  }

  if (pathname.startsWith("/collections/")) {
    const slug = pathname.slice("/collections/".length).replace(/\/+$/, "");
    if (slug && !slug.includes("/")) {
      return NextResponse.redirect(new URL(`/shop/${encodeURIComponent(slug)}${search}`, request.url), 308);
    }
  }

  if (pathname.startsWith("/category/")) {
    const slug = pathname.slice("/category/".length).replace(/\/+$/, "");
    if (slug && !slug.includes("/")) {
      return NextResponse.redirect(new URL(`/shop/${encodeURIComponent(slug)}${search}`, request.url), 308);
    }
  }

  // 2. Admin route protection
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
    const authenticated = await isValidAdminToken(token);

    if (pathname === "/admin/login") {
      if (authenticated) {
        return NextResponse.redirect(new URL("/admin", request.url));
      }
      return NextResponse.next();
    }

    if (!authenticated) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("next", `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin",
    "/admin/:path*",
    "/products",
    "/collections",
    "/collections/:path*",
    "/category/:path*",
  ],
};
