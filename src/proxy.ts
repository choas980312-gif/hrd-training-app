import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

// Public routes that don't require authentication
const PUBLIC_ROUTES = ["/login", "/register", "/survey"];

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Allow public routes and API routes for survey/auth
  if (
    PUBLIC_ROUTES.some((r) => pathname.startsWith(r)) ||
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/api/survey") ||
    pathname === "/"
  ) {
    return NextResponse.next();
  }

  // Check authentication
  const user = await getSession(req);
  if (!user) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("from", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Role-based access: general users redirected to /my-trainings
  if (user.role === "general" && pathname.startsWith("/dashboard")) {
    return NextResponse.redirect(new URL("/my-trainings", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.png$).*)"],
};
