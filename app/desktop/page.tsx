"use client";

import { useEffect, useMemo, useState } from "react";

type Message = { id: string; role: "user" | "orbit"; text: string };
type Chat = { id: string; title: string; messages: Message[]; updatedAt: number };
const KEY = "orbit-desktop-chats-v1";
const MODES = [
  { id: "game", en: "GAME MODE", ar: "الألعاب", hint: "الألعاب والاستراتيجيات وتطوير الألعاب" },
  { id: "work", en: "WORK MODE", ar: "الشغل", hint: "المشروعات والمهام والمستندات" },
  { id: "free", en: "FREE MODE", ar: "مساعدة الكمبيوتر", hint: "استخدام الجهاز وحل المشكلات" },
  { id: "personal", en: "PERSONAL MODE", ar: "الشخصي", hint: "التخطيط والتعلم والأهداف" },
  { id: "business", en: "BUSINESS MODE", ar: "الأعمال", hint: "التسويق والعملاء وإدارة الأعمال" },
] as const;
const createChat = (): Chat => ({ id: crypto.randomUUID(), title: "محادثة جديدة", updatedAt: Date.now(), messages: [{ id: "welcome", role: "orbit", text: "أهلًا، أنا ORBIT. اختار الوضع المناسب وابدأ محادثتك. المحادثات هنا محفوظة محليًا على جهازك." }] });

export default function DesktopWorkspace() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeId, setActiveId] = useState("");
  const [mode, setMode] = useState<(typeof MODES)[number]["id"]>("personal");
  const [draft, setDraft] = useState("");
  const [ready, setReady] = useState(false);\n  const [sending, setSending] = useState(false);
  const active = useMemo(() => chats.find(chat => chat.id === activeId) ?? null, [chats, activeId]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "[]");
      const initial = Array.isArray(saved) && saved.length ? saved : [createChat()];
      setChats(initial); setActiveId(initial[0].id);
    } catch {
      const initial = [createChat()]; setChats(initial); setActiveId(initial[0].id);
    }
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(chats));
  }, [chats, ready]);

  function newChat() {
    const chat = createChat(); setChats(old => [chat, ...old]); setActiveId(chat.id);
  }
  async function send() {
    const value = draft.trim();
    if (!value || !active || sending) return;
    const chatId = active.id;
    const user: Message = { id: crypto.randomUUID(), role: "user", text: value };
    const pending: Message = { id: crypto.randomUUID(), role: "orbit", text: "ORBIT يفكر..." };
    const history = active.messages
      .filter(message => message.id !== "welcome")
      .slice(-12)
      .map(message => ({ role: message.role === "orbit" ? "assistant" : "user", text: message.text }));
    const messages = [...active.messages, user, pending];
    setChats(old => old.map(chat => chat.id === chatId ? { ...chat, title: chat.title === "محادثة جديدة" ? value.slice(0, 32) : chat.title, messages, updatedAt: Date.now() } : chat));
    setDraft("");
    setSending(true);
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: value, history, mode }),
      });
      const data = await response.json().catch(() => ({}));
      const reply = response.ok && typeof data.answer === "string"
        ? data.answer
        : (typeof data.error === "string" ? data.error : "تعذر الاتصال بمحرك ORBIT. حاول مرة أخرى.");
      setChats(old => old.map(chat => chat.id === chatId
        ? { ...chat, messages: chat.messages.map(message => message.id === pending.id ? { ...message, text: reply } : message), updatedAt: Date.now() }
        : chat));
    } catch {
      setChats(old => old.map(chat => chat.id === chatId
        ? { ...chat, messages: chat.messages.map(message => message.id === pending.id ? { ...message, text: "تعذر الوصول إلى خادم ORBIT. تحقق من الاتصال وحاول مرة أخرى." } : message), updatedAt: Date.now() }
        : chat));
    } finally {
      setSending(false);
    }
  }

  return <main className="min-h-screen bg-[#08080d] text-zinc-100">
    <div className="flex min-h-screen">
      <aside className="hidden w-72 shrink-0 border-l border-white/10 bg-[#0b0b12] p-5 md:flex md:flex-col">
        <div className="mb-8 flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl border border-violet-400/30 bg-violet-400/10 text-xl text-violet-200">◉</div><div><div className="font-display text-xl font-semibold tracking-[.18em]">ORBIT</div><div className="text-[10px] tracking-[.25em] text-zinc-500">DESKTOP</div></div></div>
        <button onClick={newChat} className="rounded-xl border border-violet-400/30 bg-violet-400/10 px-4 py-3 text-right text-sm text-violet-100 hover:bg-violet-400/15">＋ محادثة جديدة</button>
        <div className="mt-8 text-[10px] tracking-[.25em] text-zinc-500">MODES</div>
        <div className="mt-3 space-y-1">{MODES.map(item => <button key={item.id} onClick={() => setMode(item.id)} className={`w-full rounded-xl px-3 py-3 text-right text-sm transition ${mode === item.id ? "bg-white/[.08] text-white" : "text-zinc-400 hover:bg-white/[.04]"}`}><span className="block font-medium">{item.en}</span><span className="mt-1 block text-xs text-zinc-500">{item.ar}</span></button>)}</div>
        <div className="mt-8 text-[10px] tracking-[.25em] text-zinc-500">RECENT CHATS</div>
        <div className="mt-3 min-h-0 flex-1 space-y-1 overflow-y-auto">{chats.map(chat => <button key={chat.id} onClick={() => setActiveId(chat.id)} className={`w-full truncate rounded-lg px-3 py-2 text-right text-xs ${chat.id === activeId ? "bg-white/10 text-white" : "text-zinc-500 hover:bg-white/[.04]"}`}>{chat.title}</button>)}</div>
        <div className="border-t border-white/10 pt-4 text-xs text-zinc-500">● التخزين المحلي مفعّل على هذا الجهاز</div>
      </aside>
      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-white/10 px-6 py-4"><div><div className="text-xs tracking-[.22em] text-violet-300">{MODES.find(item => item.id === mode)?.en}</div><h1 className="mt-1 text-lg font-semibold">{MODES.find(item => item.id === mode)?.ar}</h1></div><div className="text-xs text-zinc-500">LOCAL DESKTOP WORKSPACE</div></header>
        <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-5 py-8">
          <div className="mb-8"><p className="text-xs tracking-[.28em] text-violet-300">YOUR PERSONAL AI ORBIT</p><h2 className="mt-3 text-3xl font-semibold">مساحتك الخاصة.</h2><p className="mt-2 text-sm text-zinc-500">{MODES.find(item => item.id === mode)?.hint}</p></div>
          <div className="flex-1 space-y-4">{active?.messages.map(message => <div key={message.id} className={`max-w-3xl rounded-2xl border px-5 py-4 text-sm leading-7 ${message.role === "user" ? "mr-auto border-violet-400/20 bg-violet-400/[.08]" : "ml-auto border-white/10 bg-white/[.035]"}`}><div className="mb-2 text-[10px] tracking-[.2em] text-zinc-500">{message.role === "user" ? "YOU" : "ORBIT"}</div>{message.text}</div>)}</div>
          <div className="mt-8 rounded-2xl border border-white/10 bg-white/[.035] p-3"><textarea value={draft} onChange={event => setDraft(event.target.value)} onKeyDown={event => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); send(); } }} placeholder="اكتب رسالتك إلى ORBIT..." className="min-h-20 w-full resize-none bg-transparent p-3 text-sm outline-none placeholder:text-zinc-600" /><div className="flex items-center justify-between border-t border-white/10 pt-3"><span className="text-[11px] text-zinc-600">Enter للإرسال · Shift + Enter لسطر جديد</span><button onClick={send} disabled={!draft.trim() || sending} className="rounded-xl bg-violet-500 px-5 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-40">إرسال ↗</button></div></div>
          <p className="mt-3 text-center text-[10px] text-zinc-600">المحادثات محفوظة على جهازك. اتصال ORBIT AI يعمل عبر الإعدادات الآمنة للخادم.</p>
        </div>
      </section>
    </div>
  </main>;
}
