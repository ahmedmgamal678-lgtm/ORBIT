import { db } from "@/lib/db";
import { currentUserId } from "@/lib/api-auth";
export const runtime = "nodejs";
export async function GET() {
  const userId = await currentUserId(); if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });
  return Response.json(await db`SELECT id,text,done,created_at AS "createdAt" FROM public.orbit_tasks WHERE user_id=${userId} ORDER BY created_at DESC`);
}
export async function POST(req: Request) {
  const userId = await currentUserId(); if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const b = await req.json(); if (typeof b.text !== "string" || !b.text.trim()) return Response.json({ error: "Invalid task" }, { status: 400 });
  const [row] = await db`INSERT INTO public.orbit_tasks (id,user_id,text,done,created_at) VALUES (${crypto.randomUUID()},${userId},${b.text.trim()},false,${Date.now()}) RETURNING id,text,done,created_at AS "createdAt"`;
  return Response.json(row, { status: 201 });
}
