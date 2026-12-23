import { currentUserId } from "@/lib/api-auth";
import { db } from "@/lib/db";
import { createOrbitActionPlan } from "@/lib/orbit/action-engine";

export const runtime = "nodejs";
const MAX_BODY_BYTES = 8_000;

export async function GET() {
  const userId = await currentUserId();
  if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const rows = await db`
    SELECT id, tool_id AS "toolId", mode, status, steps, requires_confirmation AS "requiresConfirmation",
           executable, message, created_at AS "createdAt", updated_at AS "updatedAt"
    FROM public.orbit_action_plans
    WHERE user_id = ${userId}
    ORDER BY created_at DESC
    LIMIT 100
  `;
  return Response.json(rows, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(req: Request) {
  const userId = await currentUserId();
  if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const size = Number(req.headers.get("content-length") ?? 0);
  if (size > MAX_BODY_BYTES) return Response.json({ error: "Request is too large." }, { status: 413 });

  let body: unknown;
  try { body = await req.json(); }
  catch { return Response.json({ error: "Invalid JSON body." }, { status: 400 }); }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return Response.json({ error: "Expected a JSON object." }, { status: 400 });
  }
  const data = body as Record<string, unknown>;
  if (typeof data.toolId !== "string" || typeof data.mode !== "string" ||
      !data.input || typeof data.input !== "object" || Array.isArray(data.input)) {
    return Response.json({ error: "toolId, mode, and object input are required." }, { status: 400 });
  }

  let serializedInput: string;
  try { serializedInput = JSON.stringify(data.input); }
  catch { return Response.json({ error: "Input is not valid JSON." }, { status: 400 }); }
  if (!serializedInput || serializedInput.length > 4_000) {
    return Response.json({ error: "Action input is too large." }, { status: 413 });
  }

  const plan = createOrbitActionPlan({
    toolId: data.toolId,
    mode: data.mode,
    payload: data.input as Record<string, unknown>,
  });

  const [row] = await db`
    INSERT INTO public.orbit_action_plans
      (id, user_id, tool_id, mode, status, steps, input, requires_confirmation, executable, message)
    VALUES
      (${plan.id}, ${userId}, ${plan.toolId}, ${plan.mode}, ${plan.status},
       ${JSON.stringify(plan.steps)}::jsonb, ${serializedInput}::jsonb,
       ${plan.requiresConfirmation}, false, ${plan.message})
    RETURNING id, tool_id AS "toolId", mode, status, steps,
      requires_confirmation AS "requiresConfirmation", executable, message,
      created_at AS "createdAt", updated_at AS "updatedAt"
  `;

  return Response.json({ plan: row, executionEnabled: false }, {
    status: plan.status === "blocked" ? 422 : 201,
    headers: { "Cache-Control": "private, no-store" },
  });
}
