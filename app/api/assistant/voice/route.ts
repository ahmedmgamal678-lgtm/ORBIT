import { createHash } from "node:crypto";
import { currentUserId } from "@/lib/api-auth";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: Request) {
  const userId = await currentUserId();
  if (!userId) return Response.json({ error: "Please sign in again." }, { status: 401 });

  const origin = req.headers.get("origin");
  if (!origin || origin !== new URL(req.url).origin) {
    return Response.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return Response.json(
      { error: "المحادثة الصوتية الطبيعية تحتاج إعداد OPENAI_API_KEY بصلاحية Realtime على الخادم." },
      { status: 503 },
    );
  }

  if (!req.headers.get("content-type")?.includes("application/sdp")) {
    return Response.json({ error: "Invalid voice connection request." }, { status: 415 });
  }

  const sdp = await req.text();
  if (!sdp.trim() || sdp.length > 64_000) {
    return Response.json({ error: "Invalid audio connection offer." }, { status: 400 });
  }

  const form = new FormData();
  form.set("sdp", sdp);
  form.set("session", JSON.stringify({
    type: "realtime",
    model: "gpt-realtime-2.1",
    instructions: [
      "You are ORBIT, a helpful personal assistant.",
      "Speak naturally in Egyptian Arabic when the user speaks Arabic; otherwise use the user's language.",
      "Sound warm, clear, conversational, and concise. Avoid robotic phrasing and overly formal Arabic.",
      "Listen carefully, allow the user to interrupt, and do not speak over them.",
      "Use the ongoing session context. Be honest about what you can and cannot do.",
      "Never claim an external action was completed unless a connected tool confirms it.",
      "For consequential actions, explain the action and ask for confirmation before proceeding."
    ].join(" "),
    audio: { output: { voice: "marin" } }
  }));

  try {
    const upstream = await fetch("https://api.openai.com/v1/realtime/calls", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "OpenAI-Safety-Identifier": createHash("sha256").update(userId).digest("hex").slice(0, 64),
      },
      body: form,
      cache: "no-store",
      signal: AbortSignal.timeout(25_000),
    });
    const answer = await upstream.text();
    if (!upstream.ok) {
      const message = upstream.status === 401 || upstream.status === 403
        ? "مفتاح OpenAI غير صالح أو لا يملك صلاحية Realtime."
        : upstream.status === 429
          ? "وصل الاتصال الصوتي إلى حد الاستخدام. حاول لاحقًا."
          : "تعذر بدء المحادثة الصوتية. راجع إعدادات Realtime وحاول مرة أخرى.";
      return Response.json({ error: message }, { status: upstream.status >= 500 ? 502 : upstream.status });
    }
    return new Response(answer, {
      status: 200,
      headers: { "Content-Type": "application/sdp", "Cache-Control": "private, no-store" },
    });
  } catch {
    return Response.json({ error: "الاتصال بخدمة الصوت انتهت مهلته. حاول مرة أخرى." }, { status: 502 });
  }
}
