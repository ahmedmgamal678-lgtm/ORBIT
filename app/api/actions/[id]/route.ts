import { currentUserId } from "@/lib/api-auth";
import { db } from "@/lib/db";

export const runtime = "nodejs";

/** Cancel a pending plan. This endpoint never confirms or executes an action. */
export async function PATCH(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const userId = await currentUserId();
  if (!userId) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await ctx.params;
  if (!id || id.length > 100) return Response.json({ error: "Invalid plan id." }, { status: 400 });

  const rows = await db`
    UPDATE public.orbit_action_plans
    SET status = 'cancelled', updated_at = now()
    WHERE id = ${id}
      AND user_id = ${userId}
      AND status IN ('proposed', 'awaiting_confirmation', 'blocked')
      AND executable = false
    RETURNING id, tool_id AS "toolId", mode, status, steps,
      requires_confirmation AS "requiresConfirmation", executable, message,
      created_at AS "createdAt", updated_at AS "updatedAt"
  `;

  return rows.length
    ? Response.json({ plan: rows[0], executionEnabled: false }, { headers: { "Cache-Control": "private, no-store" } })
    : Response.json({ error: "Plan not found or cannot be cancelled." }, { status: 404 });
}
