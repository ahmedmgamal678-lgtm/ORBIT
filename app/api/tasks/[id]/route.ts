import { db } from "@/lib/db";
import { currentUserId } from "@/lib/api-auth";
export const runtime = "nodejs";
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const userId = await currentUserId(); if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await ctx.params, b = await req.json();
  if (typeof b.done !== "boolean") return Response.json({ error: "Invalid task" }, { status: 400 });
  const rows = await db`UPDATE public.orbit_tasks SET done=${b.done} WHERE id=${id} AND user_id=${userId} RETURNING id`;
  return rows.length ? Response.json({ ok: true }) : Response.json({ error: "Not found" }, { status: 404 });
}
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const userId = await currentUserId(); if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await ctx.params, rows = await db`DELETE FROM public.orbit_tasks WHERE id=${id} AND user_id=${userId} RETURNING id`;
  return rows.length ? Response.json({ ok: true }) : Response.json({ error: "Not found" }, { status: 404 });
}
