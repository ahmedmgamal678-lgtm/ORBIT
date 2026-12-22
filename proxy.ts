import { auth } from "@/lib/auth/server";

export default auth.middleware({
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

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
