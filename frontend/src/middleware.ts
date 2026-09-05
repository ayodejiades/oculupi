import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Next.js Edge Middleware for HTTP-Level Mobile Interception
export function middleware(request: NextRequest) {
  const userAgent = request.headers.get("user-agent") || "";
  const isMobileUA =
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(userAgent);

  const { pathname } = request.nextUrl;

  // Intercept mobile traffic attempting to access calibrated testing routes
  // Use redirect (not rewrite) so URL reflects blocked state and back-button works
  if (isMobileUA && pathname.startsWith("/test")) {
    const url = request.nextUrl.clone();
    url.pathname = "/mobile-blocked";
    return NextResponse.redirect(url, 307);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/test", "/test/:path*"],
};
