import { db } from "@/lib/db";
import { currentUserId } from "@/lib/api-auth";
export const runtime = "nodejs";
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const userId = await currentUserId(); if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await ctx.params, b = await req.json();
  if (typeof b.title !== "string" || !b.title.trim() || typeof b.content !== "string") return Response.json({ error: "Invalid memory" }, { status: 400 });
  const tags = Array.isArray(b.tags) ? b.tags.filter((x: unknown) => typeof x === "string") : [];
  const [row] = await db`UPDATE public.orbit_memories SET title=${b.title.trim()},content=${b.content},category=${typeof b.category === "string" ? b.category : "Personal"},tags=${JSON.stringify(tags)}::jsonb,updated_at=${Date.now()} WHERE id=${id} AND user_id=${userId} RETURNING id`;
  return row ? Response.json({ ok: true }) : Response.json({ error: "Not found" }, { status: 404 });
}
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const userId = await currentUserId(); if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await ctx.params;
  const rows = await db`DELETE FROM public.orbit_memories WHERE id=${id} AND user_id=${userId} RETURNING id`;
  return rows.length ? Response.json({ ok: true }) : Response.json({ error: "Not found" }, { status: 404 });
}
