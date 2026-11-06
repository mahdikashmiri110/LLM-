import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE_NAME, type Position } from "@/features/auth/session";

const ROLE_FOR_PREFIX: Record<string, Position> = {
  "/admin": "admin",
  "/teacher": "teacher",
  "/student": "student",
};

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const matchedPrefix = Object.keys(ROLE_FOR_PREFIX).find(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  if (!matchedPrefix) {
    return NextResponse.next();
  }
  const requiredRole = ROLE_FOR_PREFIX[matchedPrefix];

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  if (!session) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (session.position !== requiredRole) {
    return NextResponse.redirect(new URL(`/${session.position}`, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/teacher/:path*", "/student/:path*"],
};
