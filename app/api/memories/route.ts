import { db } from "@/lib/db";
import { currentUserId } from "@/lib/api-auth";
export const runtime = "nodejs";
export async function GET() {
  const userId = await currentUserId();
  if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const rows = await db`SELECT id,title,content,category,tags,created_at AS "createdAt",updated_at AS "updatedAt" FROM public.orbit_memories WHERE user_id=${userId} ORDER BY updated_at DESC`;
  return Response.json(rows.map(r => ({ ...r, tags: Array.isArray(r.tags) ? r.tags : [] })));
}
export async function POST(req: Request) {
  const userId = await currentUserId();
  if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const b = await req.json();
  if (typeof b.title !== "string" || !b.title.trim() || typeof b.content !== "string") return Response.json({ error: "Invalid memory" }, { status: 400 });
  const now = Date.now(), id = crypto.randomUUID(), tags = Array.isArray(b.tags) ? b.tags.filter((x: unknown) => typeof x === "string") : [];
  const [row] = await db`INSERT INTO public.orbit_memories (id,user_id,title,content,category,tags,created_at,updated_at) VALUES (${id},${userId},${b.title.trim()},${b.content},${typeof b.category === "string" ? b.category : "Personal"},${JSON.stringify(tags)}::jsonb,${now},${now}) RETURNING id,title,content,category,tags,created_at AS "createdAt",updated_at AS "updatedAt"`;
  return Response.json(row, { status: 201 });
}
