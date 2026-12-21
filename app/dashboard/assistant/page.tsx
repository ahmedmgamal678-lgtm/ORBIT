"use client";
import { useEffect, useRef, useState } from "react";
import { score, useStore } from "@/lib/store";

type Msg = { id: number; role: "user" | "assistant"; text: string; at: number; sources?: string[]; none?: boolean };
const time = (t: number) => new Date(t).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });

export default function Assistant() {
  const { ready, memories } = useStore();
  const [msgs, setMsgs] = useState<Msg[]>([{ id: 0, role: "assistant", at: 0, text: "Ask me about anything you have saved. I only answer from your memories." }]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [msgs, busy]);

  function send(e: React.FormEvent) {
    e.preventDefault();
    const q = text.trim();
    if (!q || busy || !ready) return;
    setMsgs((m) => [...m, { id: Date.now(), role: "user", text: q, at: Date.now() }]);
    setText("");
    setBusy(true);
    // Local keyword lookup. No AI provider is connected yet (planned for the AI step).
    const hits = memories.map((m) => ({ m, s: score(m, q) })).filter((r) => r.s > 0).sort((a, b) => b.s - a.s).slice(0, 3);
    setTimeout(() => {
      const reply: Msg = hits.length
        ? { id: Date.now() + 1, role: "assistant", at: Date.now(), text: hits.map((h) => `${h.m.title}: ${h.m.content}`).join("\n\n"), sources: hits.map((h) => h.m.title) }
        : { id: Date.now() + 1, role: "assistant", at: Date.now(), none: true, text: "I could not find a saved memory that matches this question, so I won't guess. You can save the answer as a new memory." };
      setMsgs((m) => [...m, reply]);
      setBusy(false);
    }, 350);
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] min-h-[28rem] flex-col lg:h-[calc(100vh-4rem)]">
      <h1 className="font-display text-2xl font-semibold">AI Assistant</h1>
      <p className="mt-1 text-sm text-mist">Answers come from your saved memories. No AI provider is connected yet.</p>
      <div className="glass mt-4 flex-1 space-y-4 overflow-y-auto rounded-3xl p-4 sm:p-6" role="log" aria-live="polite" aria-label="Conversation">
        {msgs.map((m) => (
          <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${m.role === "user" ? "bg-white/10" : "bg-gradient-to-br from-violet/25 to-volt/20"}`}>
              <p className="whitespace-pre-line">{m.text}</p>
              {m.sources && <p className="mt-2 text-xs text-mist">Used memories: {m.sources.join(", ")}</p>}
              {m.none && <p className="mt-2 text-xs text-amber-300">No matching memories</p>}
              <p className="mt-1 text-[11px] text-zinc-500">{m.role === "user" ? "You" : "ORBIT"}{m.at ? <> · <time dateTime={new Date(m.at).toISOString()}>{time(m.at)}</time></> : null}</p>
            </div>
          </div>
        ))}
        {busy && <p className="text-sm text-mist"><span className="skeleton inline-block h-3 w-24 align-middle" /> Searching your memories…</p>}
        <div ref={end} />
      </div>
      <form onSubmit={send} className="mt-3 flex gap-2">
        <input className="field" placeholder={ready ? "Ask about your memories" : "Loading your memories…"} disabled={!ready} aria-label="Message" value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn-primary disabled:opacity-50" disabled={busy || !ready}>Send</button>
      </form>
    </div>
  );
}
