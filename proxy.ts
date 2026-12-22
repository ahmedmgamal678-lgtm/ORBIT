import { NextRequest, NextResponse } from "next/server";

// The desktop app is a local, public workspace. Do not initialize Neon Auth
// for this route: desktop installs may not have website-auth environment vars.
export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  if (pathname === "/desktop" || pathname.startsWith("/desktop/")) {
    return NextResponse.next();
  }

  const { auth } = await import("@/lib/auth/server");
  const middleware = auth.middleware({
    loginUrl: "/login",
    publicRoutes: [
      "/",
      "/about",
      "/features",
      "/download",
      "/updates",
      "/desktop",
      "/pricing",
      "/privacy",
      "/terms",
      "/login",
      "/register",
    ],
  });
  return middleware(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
