import { currentUserId } from "@/lib/api-auth";
import { getOrbitToolsForMode, type OrbitToolMode } from "@/lib/orbit/tools";

export const runtime = "nodejs";

const MODES: readonly OrbitToolMode[] = ["game", "work", "free", "personal", "business"];

/**
 * Authenticated, read-only discovery endpoint.
 * It exposes the tools available in a mode, never executes them.
 */
export async function GET(req: Request) {
  const userId = await currentUserId();
  if (!userId) {
    return Response.json({ error: "Please sign in again." }, { status: 401 });
  }

  const url = new URL(req.url);
  const requestedMode = url.searchParams.get("mode");
  const mode: OrbitToolMode =
    requestedMode && MODES.includes(requestedMode as OrbitToolMode)
      ? (requestedMode as OrbitToolMode)
      : "personal";

  const tools = getOrbitToolsForMode(mode).map((tool) => ({
    id: tool.id,
    label: tool.label,
    description: tool.description,
    risk: tool.risk,
    confirmationRequired: tool.confirmationRequired,
    available: false,
    execution: "proposal_only" as const,
  }));

  return Response.json(
    {
      mode,
      tools,
      executionEnabled: false,
      notice: "Tools are discoverable but not executable in this release.",
    },
    {
      headers: {
        "Cache-Control": "private, no-store",
      },
    },
  );
}
