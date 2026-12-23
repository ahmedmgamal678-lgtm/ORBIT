import { currentUserId } from "@/lib/api-auth";
import { createOrbitActionPlan } from "@/lib/orbit/action-engine";

export const runtime = "nodejs";

const MAX_BODY_BYTES = 8_000;

/**
 * Authenticated action planner.
 * This endpoint validates and previews a plan; it never runs tools or persists actions.
 */
export async function POST(req: Request) {
  const userId = await currentUserId();
  if (!userId) {
    return Response.json({ error: "Please sign in again." }, { status: 401 });
  }

  const contentLength = Number(req.headers.get("content-length") ?? 0);
  if (contentLength > MAX_BODY_BYTES) {
    return Response.json({ error: "Request is too large." }, { status: 413 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return Response.json({ error: "Expected a JSON object." }, { status: 400 });
  }

  const data = body as Record<string, unknown>;
  if (
    typeof data.toolId !== "string" ||
    typeof data.mode !== "string" ||
    !data.input ||
    typeof data.input !== "object" ||
    Array.isArray(data.input)
  ) {
    return Response.json(
      { error: "toolId, mode, and an object input are required." },
      { status: 400 },
    );
  }

  const plan = createOrbitActionPlan({
    toolId: data.toolId,
    mode: data.mode,
    payload: data.input as Record<string, unknown>,
  });

  return Response.json(
    { plan, executionEnabled: false },
    { status: plan.status === "blocked" ? 422 : 200, headers: { "Cache-Control": "private, no-store" } },
  );
}
