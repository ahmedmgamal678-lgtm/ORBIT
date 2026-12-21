import { db } from "@/lib/db";
import { auth } from "@/lib/auth/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  let database = false;
  let authentication = false;

  try {
    await db`SELECT 1`;
    database = true;
  } catch (error) {
    console.error("System status database check failed", error);
  }

  try {
    if (process.env.NEON_AUTH_BASE_URL && process.env.NEON_AUTH_COOKIE_SECRET) {
      await auth.getSession();
      authentication = true;
    }
  } catch (error) {
    console.error("System status auth check failed", error);
  }

  const aiProvider = Boolean(
    process.env.AI_GATEWAY_API_KEY ||
    process.env.OPENAI_API_KEY ||
    process.env.ANTHROPIC_API_KEY ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
    req.headers.get("x-vercel-oidc-token")
  );

  return Response.json({
    storage: database ? "database" : "unavailable",
    database,
    authentication,
    aiProvider,
  });
}
