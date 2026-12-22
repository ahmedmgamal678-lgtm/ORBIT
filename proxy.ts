import { auth } from "@/lib/auth/server";

export default auth.middleware({
  loginUrl: "/login",
  publicRoutes: [
    "/",
    "/about",
    "/features",
    "/download",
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
