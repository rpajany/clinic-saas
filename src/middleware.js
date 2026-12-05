import { NextResponse } from "next/server";
import { env } from "@/config/env";
import { verifyToken } from "@/lib/auth/jwt";

/**
 * First gate: pages under /dashboard (and the waiting-room screen) need a valid login cookie.
 * This check is fast (no database). The dashboard layout and every API route
 * ALSO check the user in the database, so nothing relies on this gate alone.
 */
export async function middleware(request) {
  const token = request.cookies.get(env.authCookieName)?.value;
  const payload = token ? await verifyToken(token) : null;

  if (!payload) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }
  // Temporary password: the only page allowed is the account page, where it is changed.
  if (payload.mcp === true && !request.nextUrl.pathname.startsWith("/dashboard/account")) {
    return NextResponse.redirect(new URL("/dashboard/account", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/queue-display", "/print/:path*"],
};
