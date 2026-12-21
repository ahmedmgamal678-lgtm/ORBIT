import { db } from "@/lib/db";
import { currentUserId } from "@/lib/api-auth";

export const runtime = "nodejs";

const CATEGORIES = new Set(["Ideas", "Work", "Personal", "Learning"]);

function normalizeMemory(row: Record<string, unknown>) {
  let tags: unknown = row.tags;
  if (typeof tags === "string") {
    try { tags = JSON.parse(tags); } catch { tags = []; }
  }
  const toTimestamp = (value: unknown) => {
    if (typeof value === "number" && Number.isFinite(value)) return value;
    if (typeof value === "string" && value.trim()) {
      const numeric = Number(value);
      if (Number.isFinite(numeric)) return numeric;
      const parsed = Date.parse(value);
      if (Number.isFinite(parsed)) return parsed;
    }
    if (value instanceof Date) return value.getTime();
    return Date.now();
  };
  return {
    id: String(row.id ?? ""),
    title: typeof row.title === "string" ? row.title : "",
    content: typeof row.content === "string" ? row.content : "",
    category: typeof row.category === "string" && CATEGORIES.has(row.category) ? row.category : "Personal",
    tags: Array.isArray(tags) ? tags.filter((tag): tag is string => typeof tag === "string") : [],
    createdAt: toTimestamp(row.createdAt ?? row.created_at),
    updatedAt: toTimestamp(row.updatedAt ?? row.updated_at),
  };
}

export async function GET() {
  const userId = await currentUserId();
  if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const rows = await db`SELECT id,title,content,category,tags,created_at AS "createdAt",updated_at AS "updatedAt" FROM public.orbit_memories WHERE user_id=${userId} ORDER BY updated_at DESC`;
    return Response.json(rows.map((row) => normalizeMemory(row as Record<string, unknown>)));
  } catch (error) {
    console.error("GET /api/memories failed", error);
    return Response.json({ error: "Could not load memories" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const userId = await currentUserId();
  if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const body = await req.json();
    if (typeof body.title !== "string" || !body.title.trim() || typeof body.content !== "string" || !body.content.trim()) {
      return Response.json({ error: "A title and memory content are required" }, { status: 400 });
    }
    const title = body.title.trim();
    const content = body.content.trim();
    const category = typeof body.category === "string" && CATEGORIES.has(body.category) ? body.category : "Personal";
    const tags = Array.isArray(body.tags)
      ? Array.from(new Set(body.tags.filter((tag: unknown): tag is string => typeof tag === "string").map((tag: string) => tag.trim().toLowerCase()).filter(Boolean)))
      : [];
    const now = Date.now();
    const id = crypto.randomUUID();
    const [row] = await db`INSERT INTO public.orbit_memories (id,user_id,title,content,category,tags,created_at,updated_at) VALUES (${id},${userId},${title},${content},${category},${JSON.stringify(tags)}::jsonb,${now},${now}) RETURNING id,title,content,category,tags,created_at AS "createdAt",updated_at AS "updatedAt"`;
    if (!row) return Response.json({ error: "Memory was not saved" }, { status: 500 });
    return Response.json(normalizeMemory(row as Record<string, unknown>), { status: 201 });
  } catch (error) {
    console.error("POST /api/memories failed", error);
    return Response.json({ error: "Could not save memory" }, { status: 500 });
  }
}
