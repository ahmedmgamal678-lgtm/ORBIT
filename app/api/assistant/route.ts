import { db } from "@/lib/db";
import { currentUserId } from "@/lib/api-auth";
import { buildOrbitSystemPrompt } from "@/lib/orbit/core";

export const runtime = "nodejs";
export const maxDuration = 30;

type Provider = "plugsky" | "openrouter" | "openai" | "anthropic" | "gemini";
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
  // PlugSky is primary; OpenRouter free router is the no-paid fallback.
  const gatewayToken = "";
  if (!question) return Response.json({ error: "Write a question first." }, { status: 400 });
  const providerKeys: Record<Provider, string> = { plugsky: process.env.PLUGSKY_API_KEY || "", openrouter: process.env.OPENROUTER_API_KEY || "", openai: process.env.OPENAI_API_KEY || "", anthropic: process.env.ANTHROPIC_API_KEY || "", gemini: process.env.GOOGLE_GENERATIVE_AI_API_KEY || "" };
  const provider: Provider = providerKeys.plugsky ? "plugsky" : "openrouter";
  const effectiveApiKey = provider === "plugsky" ? providerKeys.plugsky : providerKeys.openrouter;

  const rows = await db`SELECT title,content,tags FROM public.orbit_memories WHERE user_id=${userId} ORDER BY updated_at DESC LIMIT 500`;
  const words = question.toLowerCase().split(/\s+/).filter(w=>w.length>1);
  const ranked = rows.map(row => {
    const title = String(row.title ?? ""), content = String(row.content ?? ""), tags = Array.isArray(row.tags) ? row.tags.join(" ") : "";
    const score = words.reduce((n,w)=>n+(title.toLowerCase().includes(w)?4:0)+(tags.toLowerCase().includes(w)?3:0)+(content.toLowerCase().includes(w)?1:0),0);
    return { title, content, score };
  }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,8);



  const context = ranked.map((m,i)=>`[Memory ${i+1}] ${m.title}\n${m.content.slice(0,5000)}`).join("\n\n");
  if (!effectiveApiKey) {
    return Response.json({ error: "No free AI provider is configured. Add PLUGSKY_API_KEY or OPENROUTER_API_KEY to the server environment.", code: "NO_FREE_PROVIDER_CONFIGURED" }, { status: 503 });
  }

  const system = buildOrbitSystemPrompt(mode, ranked.map((memory) => ({ title: memory.title, content: memory.content })));
  const controller = new AbortController();
  const timeout = setTimeout(()=>controller.abort(),25000);
  try {
    let answer = "";
    if (provider === "plugsky") {
      // Free-tier guard: never allow a paid Plugsky model to be selected by environment configuration.
      const configuredModel = process.env.PLUGSKY_MODEL || "plugsky-micro";
      const model = configuredModel === "plugsky-lite" ? "plugsky-lite" : "plugsky-micro";
      const r = await fetch("https://api.plugsky.com/v1/chat/completions", {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Authorization": `Bearer ${effectiveApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          temperature: 0.65,
          max_tokens: 512,
          messages: [{ role: "system", content: system }, ...history, { role: "user", content: question }],
        }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        const providerMessage = typeof data?.error?.message === "string"
          ? data.error.message.slice(0, 240)
          : typeof data?.message === "string" ? data.message.slice(0, 240) : "";
        const message = r.status === 401
          ? "PlugSky rejected the server key (401). Make sure PLUGSKY_API_KEY contains an active key created in PlugSky, not an OpenRouter key."
          : r.status === 403
            ? "PlugSky denied this key (403). The key may be missing chat/inference permission."
            : r.status === 429
              ? "PlugSky free-tier limit reached or service is busy. ORBIT stopped the request; no paid model was selected."
              : r.status === 402
                ? "PlugSky reports that this account cannot use the request. ORBIT will not switch to a paid plan."
                : `PlugSky request failed (HTTP ${r.status}). ${providerMessage || "Check the PlugSky key, model access, and account limits."}`;
        if ((r.status === 429 || r.status === 503) && providerKeys.openrouter) {
          const fallback = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            signal: controller.signal,
            headers: {
              "Authorization": "Bearer " + providerKeys.openrouter,
              "Content-Type": "application/json",
              "HTTP-Referer": process.env.ORBIT_SITE_URL || "https://orbit-eight-swart.vercel.app",
              "X-Title": "ORBIT",
            },
            body: JSON.stringify({
              model: "openrouter/free",
              temperature: 0.65,
              max_tokens: 1800,
              messages: [{ role: "system", content: system }, ...history, { role: "user", content: question }],
            }),
          });
          const fallbackData = await fallback.json().catch(() => ({}));
          if (!fallback.ok) {
            const fallbackMessage = fallback.status === 429
              ? "PlugSky is busy and OpenRouter free-model limits were also reached. No paid model was selected."
              : fallback.status === 402
                ? "OpenRouter cannot process this free request. No paid model was selected."
                : "Both free providers are temporarily unavailable. Please try again.";
            return Response.json({ error: fallbackMessage, code: "FREE_FALLBACK_HTTP_" + fallback.status }, { status: 502 });
          }
          answer = fallbackData.choices?.[0]?.message?.content ?? "";
        } else {
          return Response.json({ error: message, code: "PLUGSKY_HTTP_" + r.status }, { status: 502 });
        }
      } else {
        answer = data.choices?.[0]?.message?.content ?? "";
      }
    } else if (provider === "openrouter") {
      const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Authorization": `Bearer ${effectiveApiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": process.env.ORBIT_SITE_URL || "https://orbit-eight-swart.vercel.app",
          "X-Title": "ORBIT",
        },
        body: JSON.stringify({
          model: "openrouter/free",
          temperature: 0.65,
          max_tokens: 1800,
          messages: [{ role: "system", content: system }, ...history, { role: "user", content: question }],
        }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) return Response.json({ error: r.status === 401 ? "OpenRouter API key rejected. Check the key." : r.status === 402 ? "OpenRouter account has no available credits for this request." : r.status === 429 ? "OpenRouter rate limit reached. Try again shortly." : "OpenRouter could not complete the request. Check the account, model, and limits." }, { status: 502 });
      answer = data.choices?.[0]?.message?.content ?? "";
    } else if (gatewayToken) {
      const gatewayResponse = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
        method: "POST",
        signal: controller.signal,
        headers: { "Authorization": `Bearer ${gatewayToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: process.env.ORBIT_AI_MODEL || "openai/gpt-4.1-mini",
          temperature: 0.65,
          max_tokens: 1800,
          messages: [{ role: "system", content: system }, ...history, { role: "user", content: question }],
        }),
      });
      const gatewayData = await gatewayResponse.json().catch(() => ({}));
      if (!gatewayResponse.ok) {
        const message = gatewayResponse.status === 401 ? "Vercel AI Gateway authentication failed. Check project OIDC access." :
          gatewayResponse.status === 402 ? "AI Gateway credits or billing are not available for this team." :
          gatewayResponse.status === 429 ? "AI Gateway rate limit reached. Please wait and try again." :
          "AI Gateway could not complete the request. Please try again.";
        return Response.json({ error: message }, { status: 502 });
      }
      answer = gatewayData.choices?.[0]?.message?.content ?? "";
    } else if (provider === "openai") {
      const r = await fetch("https://api.openai.com/v1/chat/completions",{method:"POST",signal:controller.signal,headers:{"Authorization":`Bearer ${effectiveApiKey}`,"Content-Type":"application/json"},body:JSON.stringify({model:process.env.ORBIT_AI_MODEL || "gpt-4.1-mini",temperature:0.65,max_tokens:1800,messages:[{role:"system",content:system},...history,{role:"user",content:question}]})});
      const data = await r.json();
      if (!r.ok) return Response.json({error:r.status===401?"The OpenAI API key was rejected. Check the key and try again.":"The OpenAI request failed. Check your provider account and try again."},{status:502});
      answer = data.choices?.[0]?.message?.content ?? "";
    } else if (provider === "anthropic") {
      const r = await fetch("https://api.anthropic.com/v1/messages",{method:"POST",signal:controller.signal,headers:{"x-api-key":effectiveApiKey,"anthropic-version":"2023-06-01","Content-Type":"application/json"},body:JSON.stringify({model:process.env.ORBIT_AI_MODEL || "claude-3-5-haiku-latest",max_tokens:1800,system,messages:[...history,{role:"user",content:question}]})});
      const data = await r.json();
      if (!r.ok) return Response.json({error:r.status===401?"The Anthropic API key was rejected. Check the key and try again.":"The Anthropic request failed. Check your provider account and try again."},{status:502});
      answer = data.content?.filter((x:{type:string})=>x.type==="text").map((x:{text:string})=>x.text).join("\n") ?? "";
    } else {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent`,{method:"POST",signal:controller.signal,headers:{"Content-Type":"application/json","x-goog-api-key":effectiveApiKey},body:JSON.stringify({systemInstruction:{parts:[{text:system}]},contents:[...history.map(m=>({role:m.role==="assistant"?"model":"user",parts:[{text:m.content}]})),{role:"user",parts:[{text:question}]}],generationConfig:{temperature:0.65,maxOutputTokens:1800}})});
      const data = await r.json();
      if (!r.ok) return Response.json({error:r.status===400||r.status===403?"The Gemini API key was rejected or does not have access. Check the key and try again.":"The Gemini request failed. Check your provider account and try again."},{status:502});
      answer = data.candidates?.[0]?.content?.parts?.map((x:{text?:string})=>x.text??"").join("\n") ?? "";
    }
    if (!answer.trim()) return Response.json({error:"The provider returned an empty response. Please try again."},{status:502});
    return Response.json({answer:answer.trim(),sources:ranked.map(m=>m.title)});
  } catch (error) {
    const message = error instanceof Error && error.name==="AbortError" ? "The AI request timed out. Please try again." : "Could not reach the AI provider. Please try again.";
    return Response.json({error:message},{status:502});
  } finally { clearTimeout(timeout); }
}
