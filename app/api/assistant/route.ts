import { db } from "@/lib/db";
import { currentUserId } from "@/lib/api-auth";

export const runtime = "nodejs";
export const maxDuration = 30;

type Provider = "openai" | "anthropic" | "gemini";
const clean = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0,max) : "";

export async function POST(req: Request) {
  const userId = await currentUserId();
  if (!userId) return Response.json({ error: "Please sign in again." }, { status: 401 });

  let body: { question?: unknown; provider?: unknown; apiKey?: unknown; history?: unknown };
  try { body = await req.json(); } catch { return Response.json({ error: "Invalid request." }, { status: 400 }); }
  const question = clean(body.question, 2000);
  const history = Array.isArray(body.history) ? body.history.slice(-12).flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    const role = row.role === "assistant" ? "assistant" : row.role === "user" ? "user" : null;
    const text = clean(row.text, 2000);
    return role && text ? [{ role, content: text }] : [];
  }) : [];
  const gatewayToken = process.env.AI_GATEWAY_API_KEY || "";
  if (!question) return Response.json({ error: "Write a question first." }, { status: 400 });
  const providerKeys: Record<Provider, string> = { openai: process.env.OPENAI_API_KEY || "", anthropic: process.env.ANTHROPIC_API_KEY || "", gemini: process.env.GOOGLE_GENERATIVE_AI_API_KEY || "" };
  const provider = (["openai","anthropic","gemini"] as Provider[]).find((name) => providerKeys[name]) || "openai";
  const effectiveApiKey = providerKeys[provider];

  const rows = await db`SELECT title,content,tags FROM public.orbit_memories WHERE user_id=${userId} ORDER BY updated_at DESC LIMIT 500`;
  const words = question.toLowerCase().split(/\s+/).filter(w=>w.length>1);
  const ranked = rows.map(row => {
    const title = String(row.title ?? ""), content = String(row.content ?? ""), tags = Array.isArray(row.tags) ? row.tags.join(" ") : "";
    const score = words.reduce((n,w)=>n+(title.toLowerCase().includes(w)?4:0)+(tags.toLowerCase().includes(w)?3:0)+(content.toLowerCase().includes(w)?1:0),0);
    return { title, content, score };
  }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,8);

  if (!ranked.length && !gatewayToken && !effectiveApiKey) return Response.json({ answer: "أقدر أساعدك في تنظيم المحادثة، لكن تشغيل الإجابات الذكية العامة يحتاج ربط مزود AI من إعدادات الخادم. حاليًا لم أجد ذكريات مرتبطة بسؤالك.", sources: [], mode: "memory-search" });

  const context = ranked.map((m,i)=>`[Memory ${i+1}] ${m.title}\n${m.content.slice(0,5000)}`).join("\n\n");
  if (!gatewayToken && !effectiveApiKey) {
    const excerpts = ranked.slice(0,5).map((m) => `• ${m.title}: ${m.content.slice(0,900)}`).join("\\n\\n");
    return Response.json({ answer: `لقيت المعلومات دي في ذكرياتك المحفوظة:\\n\\n${excerpts}\\n\\nدي نتائج بحث من بيانات ORBIT المحفوظة، مش إجابة مولّدة بالذكاء الاصطناعي.`, sources: ranked.slice(0,5).map(m=>m.title), mode: "memory-search" });
  }

  const system = "You are ORBIT, a capable personal assistant. Speak naturally in the user's language. Use recent conversation for continuity. You may use saved memories as personal context, but distinguish remembered facts from general knowledge. Never claim to have performed an external action unless a connected tool confirms it. For publishing, sending, purchases, or other consequential actions, prepare a draft and ask for confirmation before execution. Be honest about unavailable integrations.\\n\\nSAVED MEMORIES:\\n"+context;
  const controller = new AbortController();
  const timeout = setTimeout(()=>controller.abort(),25000);
  try {
    let answer = "";
    if (gatewayToken) {
      const gatewayResponse = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
        method: "POST",
        signal: controller.signal,
        headers: { "Authorization": `Bearer ${gatewayToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash-lite",
          temperature: 0.2,
          max_tokens: 1200,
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
      const r = await fetch("https://api.openai.com/v1/chat/completions",{method:"POST",signal:controller.signal,headers:{"Authorization":`Bearer ${effectiveApiKey}`,"Content-Type":"application/json"},body:JSON.stringify({model:"gpt-4o-mini",temperature:0.2,messages:[{role:"system",content:system},...history,{role:"user",content:question}]})});
      const data = await r.json();
      if (!r.ok) return Response.json({error:r.status===401?"The OpenAI API key was rejected. Check the key and try again.":"The OpenAI request failed. Check your provider account and try again."},{status:502});
      answer = data.choices?.[0]?.message?.content ?? "";
    } else if (provider === "anthropic") {
      const r = await fetch("https://api.anthropic.com/v1/messages",{method:"POST",signal:controller.signal,headers:{"x-api-key":effectiveApiKey,"anthropic-version":"2023-06-01","Content-Type":"application/json"},body:JSON.stringify({model:"claude-haiku-4-5-20251001",max_tokens:1200,system,messages:[...history,{role:"user",content:question}]})});
      const data = await r.json();
      if (!r.ok) return Response.json({error:r.status===401?"The Anthropic API key was rejected. Check the key and try again.":"The Anthropic request failed. Check your provider account and try again."},{status:502});
      answer = data.content?.filter((x:{type:string})=>x.type==="text").map((x:{text:string})=>x.text).join("\n") ?? "";
    } else {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent`,{method:"POST",signal:controller.signal,headers:{"Content-Type":"application/json","x-goog-api-key":effectiveApiKey},body:JSON.stringify({systemInstruction:{parts:[{text:system}]},contents:[...history.map(m=>({role:m.role==="assistant"?"model":"user",parts:[{text:m.content}]})),{role:"user",parts:[{text:question}]}],generationConfig:{temperature:0.2,maxOutputTokens:1200}})});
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
