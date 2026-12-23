import { currentUserId } from "@/lib/api-auth";
import { getOrbitCapabilities } from "@/lib/orbit/capabilities";
import type { OrbitMode } from "@/lib/orbit/core";

export const runtime = "nodejs";

const MODES: readonly OrbitMode[] = ["game", "work", "free", "personal", "business"];

/** Authenticated read-only endpoint for the actual ORBIT capability map. */
export async function GET(req: Request) {
  const userId = await currentUserId();
  if (!userId) {
    return Response.json({ error: "Please sign in again." }, { status: 401 });
  }

  const requestedMode = new URL(req.url).searchParams.get("mode");
  if (requestedMode && !MODES.includes(requestedMode as OrbitMode)) {
    return Response.json({ error: "Unsupported ORBIT mode." }, { status: 400 });
  }

  const mode = requestedMode as OrbitMode | null;
  const capabilities = getOrbitCapabilities(mode ?? undefined);
  return Response.json(
    {
      product: "ORBIT",
      mode: mode ?? "all",
      capabilities,
      counts: {
        available: capabilities.filter((item) => item.status === "available").length,
        proposalOnly: capabilities.filter((item) => item.status === "proposal_only").length,
        planned: capabilities.filter((item) => item.status === "planned").length,
      },
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
