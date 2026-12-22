export type OrbitToolMode = "game" | "work" | "free" | "personal" | "business";
export type OrbitRisk = "read" | "write" | "external";

export type OrbitToolDefinition = {
  id: string;
  label: string;
  description: string;
  modes: OrbitToolMode[];
  risk: OrbitRisk;
  execution: "proposal_only";
  confirmationRequired: boolean;
};

const ALL_MODES: OrbitToolMode[] = ["game", "work", "free", "personal", "business"];

/**
 * ORBIT's first tool catalog is deliberately proposal-only.
 * Registering a tool does not grant access to the user's device or accounts.
 * A real executor must be added server-side and permission-checked separately.
 */
export const ORBIT_TOOLS: readonly OrbitToolDefinition[] = [
  {
    id: "search_web",
    label: "Web research",
    description: "Prepare a web research request and summarize the information the user asks to find.",
    modes: ALL_MODES,
    risk: "read",
    execution: "proposal_only",
    confirmationRequired: false,
  },
  {
    id: "create_task",
    label: "Create task",
    description: "Prepare a task with a title, details, and optional due date.",
    modes: ["work", "personal", "business"],
    risk: "write",
    execution: "proposal_only",
    confirmationRequired: true,
  },
  {
    id: "read_file",
    label: "Read a file",
    description: "Request access to a user-selected file and summarize its contents.",
    modes: ["work", "free", "business"],
    risk: "read",
    execution: "proposal_only",
    confirmationRequired: true,
  },
  {
    id: "open_app",
    label: "Open an application",
    description: "Prepare a request to open an application explicitly selected by the user.",
    modes: ["game", "work", "free", "personal"],
    risk: "write",
    execution: "proposal_only",
    confirmationRequired: true,
  },
  {
    id: "send_email",
    label: "Send email",
    description: "Prepare an email draft for the user to review before sending.",
    modes: ["work", "personal", "business"],
    risk: "external",
    execution: "proposal_only",
    confirmationRequired: true,
  },
  {
    id: "delete_file",
    label: "Delete a file",
    description: "Prepare a deletion request for a specifically selected file.",
    modes: ["work", "free", "business"],
    risk: "external",
    execution: "proposal_only",
    confirmationRequired: true,
  },
] as const;

export type OrbitToolProposal = {
  toolId: string;
  mode: OrbitToolMode;
  input: Record<string, unknown>;
};

export type OrbitToolDecision =
  | { allowed: false; status: "blocked"; reason: string }
  | {
      allowed: true;
      status: "awaiting_confirmation" | "proposal_only";
      tool: OrbitToolDefinition;
      input: Record<string, unknown>;
      message: string;
    };

const MAX_INPUT_CHARS = 4000;

function sanitizeInput(input: Record<string, unknown>): Record<string, unknown> | null {
  try {
    const serialized = JSON.stringify(input);
    if (!serialized || serialized.length > MAX_INPUT_CHARS) return null;
    const parsed: unknown = JSON.parse(serialized);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}

/**
 * Evaluates a proposed tool call without executing it.
 * Unknown tools, mode mismatches, and malformed/oversized inputs are denied.
 */
export function evaluateOrbitToolProposal(proposal: OrbitToolProposal): OrbitToolDecision {
  const tool = ORBIT_TOOLS.find((item) => item.id === proposal.toolId);
  if (!tool) {
    return { allowed: false, status: "blocked", reason: "This tool is not registered in ORBIT." };
  }

  if (!tool.modes.includes(proposal.mode)) {
    return { allowed: false, status: "blocked", reason: "This tool is not available in the active mode." };
  }

  const input = sanitizeInput(proposal.input);
  if (!input) {
    return { allowed: false, status: "blocked", reason: "The tool input is invalid or too large." };
  }

  if (tool.confirmationRequired) {
    return {
      allowed: true,
      status: "awaiting_confirmation",
      tool,
      input,
      message: "This action requires the user's explicit confirmation before execution.",
    };
  }

  return {
    allowed: true,
    status: "proposal_only",
    tool,
    input,
    message: "The tool is registered, but no executor is connected yet. Do not claim the action was completed.",
  };
}

export function getOrbitToolsForMode(mode: OrbitToolMode): OrbitToolDefinition[] {
  return ORBIT_TOOLS.filter((tool) => tool.modes.includes(mode)).map((tool) => ({ ...tool, modes: [...tool.modes] }));
}
