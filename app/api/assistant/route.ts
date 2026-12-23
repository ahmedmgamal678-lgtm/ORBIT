import { db } from "@/lib/db";
import { currentUserId } from "@/lib/api-auth";
import { buildOrbitSystemPrompt } from "@/lib/orbit/core";

export const runtime = "nodejs";
export const maxDuration = 30;

type Provider = "plugsky" | "openrouter" | "groq" | "openai" | "anthropic" | "gemini";
const clean = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0,max) : "";

export async function POST(req: Request) {
  const userId = await currentUserId();
  if (!userId) return Response.json({ error: "Please sign in again." }, { status: 401 });

  let body: { question?: unknown; provider?: unknown; apiKey?: unknown; history?: unknown; mode?: unknown };
  try { body = await req.json(); } catch { return Response.json({ error: "Invalid request." }, { status: 400 }); }
  const question = clean(body.question, 2000);
  const mode = (["game","work","free","personal","business"] as const).includes(body.mode as any) ? body.mode as "game"|"work"|"free"|"personal"|"business" : "personal";
  let history = Array.isArray(body.history) ? body.history.slice(-12).flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    const role = row.role === "assistant" ? "assistant" : row.role === "user" ? "user" : null;
    const text = clean(row.text, 2000);
    return role && text ? [{ role, content: text }] : [];
  }) : [];
  if (history.length && history[history.length - 1].role === "user" && history[history.length - 1].content === question) history = history.slice(0, -1);
  // Free-provider failover order: PlugSky -> Groq -> OpenRouter.
  if (!question) return Response.json({ error: "Write a question first." }, { status: 400 });
  const providerKeys = {
    plugsky: process.env.PLUGSKY_API_KEY || "",
    groq: process.env.groq_API_KEY || process.env.GROQ_API_KEY || "",
    openrouter: process.env.openrouter_API_KEY || process.env.OPENROUTER_API_KEY || "",
  };
  const availableProviders: Array<"plugsky" | "groq" | "openrouter"> = [
    ...(providerKeys.plugsky ? ["plugsky" as const] : []),
    ...(providerKeys.groq ? ["groq" as const] : []),
    ...(providerKeys.openrouter ? ["openrouter" as const] : []),
  ];
  if (!availableProviders.length) {
    return Response.json({ error: "No AI provider key is configured. Add PLUGSKY_API_KEY, groq_API_KEY, or openrouter_API_KEY in Vercel.", code: "NO_PROVIDER_CONFIGURED" }, { status: 503 });
  }

  const rows = await db`SELECT title,content,tags FROM public.orbit_memories WHERE user_id=${userId} ORDER BY updated_at DESC LIMIT 500`;
  const words = question.toLowerCase().split(/\s+/).filter(w=>w.length>1);
  const ranked = rows.map(row => {
    const title = String(row.title ?? ""), content = String(row.content ?? ""), tags = Array.isArray(row.tags) ? row.tags.join(" ") : "";
    const score = words.reduce((n,w)=>n+(title.toLowerCase().includes(w)?4:0)+(tags.toLowerCase().includes(w)?3:0)+(content.toLowerCase().includes(w)?1:0),0);
    return { title, content, score };
  }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,8);



  const context = ranked.map((m,i)=>`[Memory ${i+1}] ${m.title}\n${m.content.slice(0,5000)}`).join("\n\n");
  const system = buildOrbitSystemPrompt(mode, ranked.map((memory) => ({ title: memory.title, content: memory.content })));
  try {
    let answer = "";
    let lastProviderError = "All configured free AI providers are temporarily unavailable.";
    let usedProvider: string | null = null;

    for (const candidate of availableProviders) {
      const controller = new AbortController();
      const providerTimeout = setTimeout(() => controller.abort(), 8000);
      try {
        let endpoint = "";
        let model = "";
        const headers: Record<string,string> = { "Content-Type": "application/json" };
        if (candidate === "plugsky") {
          endpoint = "https://api.plugsky.com/v1/chat/completions";
          headers.Authorization = "Bearer " + providerKeys.plugsky;
          const configured = process.env.PLUGSKY_MODEL || "plugsky-micro";
          model = configured === "plugsky-lite" ? "plugsky-lite" : "plugsky-micro";
        } else if (candidate === "groq") {
          endpoint = "https://api.groq.com/openai/v1/chat/completions";
          headers.Authorization = "Bearer " + providerKeys.groq;
          model = "openai/gpt-oss-20b";
        } else {
          endpoint = "https://openrouter.ai/api/v1/chat/completions";
          headers.Authorization = "Bearer " + providerKeys.openrouter;
          headers["HTTP-Referer"] = process.env.ORBIT_SITE_URL || "https://orbit-eight-swart.vercel.app";
          headers["X-Title"] = "ORBIT";
          model = "openrouter/free";
        }

        const response = await fetch(endpoint, {
          method: "POST",
          signal: controller.signal,
          headers,
          body: JSON.stringify({
            model,
            temperature: 0.65,
            max_tokens: 1800,
            messages: [{ role: "system", content: system }, ...history, { role: "user", content: question }],
          }),
        });
        const data = await response.json().catch(() => ({}));
        if (response.ok) {
          answer = data.choices?.[0]?.message?.content ?? "";
          if (answer.trim()) {
            usedProvider = candidate;
            break;
          }
          lastProviderError = candidate + " returned an empty response.";
          continue;
        }

        const status = response.status;
        lastProviderError = candidate === "plugsky"
          ? status === 401 ? "PlugSky API key was rejected." : status === 402 ? "PlugSky account cannot process this request." : status === 429 ? "PlugSky free-tier limit reached or service is busy." : "PlugSky request failed (HTTP " + status + ")."
          : candidate === "groq"
            ? status === 401 ? "Groq API key was rejected." : status === 402 ? "Groq account cannot process this request." : status === 429 ? "Groq rate limit reached." : "Groq request failed (HTTP " + status + ")."
            : status === 401 ? "OpenRouter API key was rejected." : status === 402 ? "OpenRouter has no available free request for this account." : status === 429 ? "OpenRouter free-model limit reached." : "OpenRouter request failed (HTTP " + status + ").";
        // Move to the next configured provider for authentication, quota, model, and temporary service errors.
        if ([400,401,402,403,404,408,429].includes(status) || status >= 500) continue;
        break;
      } catch (providerError) {
        lastProviderError = providerError instanceof Error && providerError.name === "AbortError"
          ? candidate + " timed out; trying the next configured provider."
          : candidate + " could not be reached; trying the next configured provider.";
      } finally {
        clearTimeout(providerTimeout);
      }
    }

    if (!answer.trim()) {
      return Response.json({
        error: lastProviderError + " ORBIT tried the configured providers in order and did not select a paid model.",
        code: "ALL_FREE_PROVIDERS_FAILED",
      }, { status: 502 });
    }
    if (!answer.trim()) return Response.json({error:"The provider returned an empty response. Please try again."},{status:502});
    return Response.json({answer:answer.trim(),sources:ranked.map(m=>m.title),provider:usedProvider});
  } catch (error) {
    const message = error instanceof Error && error.name==="AbortError" ? "The AI request timed out. Please try again." : "Could not reach the AI provider. Please try again.";
    return Response.json({error:message},{status:502});
  }
}
