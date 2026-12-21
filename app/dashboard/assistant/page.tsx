"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";

type Msg = { id: string; role: "user" | "assistant"; text: string; sources?: string[] };
type Chat = { id: string; title: string; updatedAt: number; messages: Msg[] };
const STORAGE_KEY = "orbit-assistant-chats-v1";
const welcome: Msg = { id: "welcome", role: "assistant", text: "أنا ORBIT، مساعدك الشخصي. احكيلي محتاج تعمل إيه، ونرتّبها خطوة بخطوة. أقدر أبحث في ذكرياتك وأساعدك تخطط وتحوّل كلامك لمهام." };

function readChats(): Chat[] {
  try { const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"); return Array.isArray(value) ? value.filter((x) => x && typeof x.id === "string" && Array.isArray(x.messages)) : []; }
  catch { return []; }
}
function makeChat(): Chat { return { id: crypto.randomUUID(), title: "محادثة جديدة", updatedAt: Date.now(), messages: [welcome] }; }

export default function Assistant() {
  const { ready } = useStore();
  const [chats,setChats]=useState<Chat[]>([]);
  const [activeId,setActiveId]=useState("");
  const [text,setText]=useState("");
  const [busy,setBusy]=useState(false);
  const [listening,setListening]=useState(false);
  const [voiceReplies,setVoiceReplies]=useState(true);
  const recognition=useRef<any>(null);
  const end=useRef<HTMLDivElement>(null);
  const active=useMemo(()=>chats.find(c=>c.id===activeId) ?? null,[chats,activeId]);

  useEffect(()=>{ const saved=readChats(); const initial=saved.length?saved:[makeChat()]; setChats(initial); setActiveId(initial[0].id); },[]);
  useEffect(()=>{ if(chats.length) localStorage.setItem(STORAGE_KEY,JSON.stringify(chats)); },[chats]);
  useEffect(()=>{end.current?.scrollIntoView({block:"end",behavior:"smooth"})},[active?.messages,busy]);
  useEffect(()=>()=>{recognition.current?.stop(); if(typeof window!=="undefined")window.speechSynthesis?.cancel();},[]);

  function toggleVoiceInput(){
    if(listening){recognition.current?.stop();setListening(false);return;}
    const SpeechRecognition=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;
    if(!SpeechRecognition){window.alert("التعرّف على الصوت غير مدعوم في المتصفح ده. جرّب Chrome أو Edge.");return;}
    const instance=new SpeechRecognition();
    instance.lang="ar-EG"; instance.continuous=false; instance.interimResults=true;
    instance.onresult=(event:any)=>{let transcript="";for(let i=event.resultIndex;i<event.results.length;i++)transcript+=event.results[i][0].transcript;setText(transcript);};
    instance.onerror=()=>setListening(false);
    instance.onend=()=>setListening(false);
    recognition.current=instance;setListening(true);instance.start();
  }
  function speak(textToSpeak:string){
    if(!voiceReplies||!("speechSynthesis" in window))return;
    window.speechSynthesis.cancel();
    const utterance=new SpeechSynthesisUtterance(textToSpeak);
    utterance.lang="ar-EG";utterance.rate=1;utterance.pitch=1;
    window.speechSynthesis.speak(utterance);
  }

  function updateMessages(id:string,messages:Msg[]) {
    setChats(old=>old.map(c=>c.id===id?{...c,messages,updatedAt:Date.now(),title:c.title==="محادثة جديدة"?(messages.find(m=>m.role==="user")?.text.slice(0,38)||c.title):c.title}:c));
  }
  function newChat(){ const chat=makeChat(); setChats(old=>[chat,...old]); setActiveId(chat.id); }
  function removeChat(id:string){ const remaining=chats.filter(c=>c.id!==id); const next=remaining.length?remaining:[makeChat()]; setChats(next); if(activeId===id)setActiveId(next[0].id); }

  async function send(e:React.FormEvent){
    e.preventDefault(); const question=text.trim();
    if(!question||busy||!ready||!active)return;
    const userMessage:Msg={id:crypto.randomUUID(),role:"user",text:question};
    const prior=active.messages.filter(m=>m.id!=="welcome").slice(-12);
    const pending=[...active.messages,userMessage];
    updateMessages(active.id,pending); setText(""); setBusy(true);
    try{
      const response=await fetch("/api/assistant",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({question,history:[...prior,userMessage].map(m=>({role:m.role,text:m.text}))})});
      const data=await response.json(); if(!response.ok)throw new Error(data.error||"تعذر الحصول على رد.");
      updateMessages(active.id,[...pending,{id:crypto.randomUUID(),role:"assistant",text:data.answer,sources:data.sources}]);
      speak(data.answer);
    }catch(error){updateMessages(active.id,[...pending,{id:crypto.randomUUID(),role:"assistant",text:error instanceof Error?error.message:"حصل خطأ. جرّب تاني."}]);}
    finally{setBusy(false);}
  }

  return <div className="flex min-h-[calc(100vh-8rem)] flex-col gap-4 lg:h-[calc(100vh-4rem)]">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="font-display text-2xl font-semibold">ORBIT Assistant</h1><p className="mt-1 text-sm text-mist">مساعدك الشخصي لتنظيم أفكارك ومهامك ومحادثاتك.</p></div>
      <button onClick={newChat} className="btn-primary">＋ محادثة جديدة</button>
    </div>
    <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[230px_minmax(0,1fr)]">
      <aside className="max-h-44 overflow-y-auto p-1 lg:max-h-none">
        <p className="mb-2 px-2 text-xs font-semibold uppercase tracking-widest text-zinc-500">محادثاتك</p>
        <div className="space-y-1">{chats.map(c=><div key={c.id} className={`flex items-center gap-1 border-b border-white/5 ${c.id===activeId?"text-white":"text-zinc-400 hover:text-white"}`}>
          <button onClick={()=>setActiveId(c.id)} className="min-w-0 flex-1 truncate px-3 py-2.5 text-left text-sm">{c.title}</button>
          <button onClick={()=>removeChat(c.id)} aria-label="حذف المحادثة" className="px-2 text-zinc-500 hover:text-red-400">×</button>
        </div>)}</div>
      </aside>
      <section className="relative isolate flex min-h-[28rem] min-w-0 flex-col overflow-hidden p-1 sm:p-2">
        <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/3 -z-10 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-500/20 blur-[110px]" />
        <div className="mb-3 flex items-center justify-between pb-3"><div><p className="font-medium">محادثة ORBIT</p><p className="text-xs text-mist">السياق الأخير من المحادثة يُرسل مع رسالتك</p></div><span className="h-2 w-2 rounded-full bg-violet-400"/></div>
        <div className="flex-1 space-y-5 overflow-y-auto py-3" role="log" aria-live="polite">
          {(active?.messages??[]).map(m=><div key={m.id} className={`flex ${m.role==="user"?"justify-end":"justify-start"}`}>
            <div className="max-w-[90%] text-sm"><p className="mb-1 text-[10px] text-zinc-500">{m.role==="user"?"أنت":"ORBIT"}</p><p className="whitespace-pre-wrap leading-7">{m.text}</p>{m.sources?.length?<p className="mt-2 text-xs text-zinc-500">المصادر: {m.sources.join("، ")}</p>:null}</div>
          </div>)}
          {busy?<p className="text-sm text-mist">ORBIT بيفكر…</p>:null}<div ref={end}/>
        </div>
        <form onSubmit={send} className="mt-3 flex items-end gap-2 pt-3">\n          <button type="button" onClick={toggleVoiceInput} disabled={!ready||busy} aria-label={listening?"إيقاف الاستماع":"ابدأ التحدث"} title={listening?"إيقاف الاستماع":"ابدأ التحدث"} className={`h-11 shrink-0 px-3 text-sm ${listening?"text-red-400":"text-zinc-300 hover:text-white"}`}>{listening?"■":"🎙️"}</button>
          <textarea className="field min-h-12 resize-y" rows={2} placeholder={ready?"اكتب اللي محتاجه…":"جاري تحميل بياناتك…"} disabled={!ready||busy} value={text} onChange={e=>setText(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();e.currentTarget.form?.requestSubmit();}}} aria-label="رسالتك"/>
          <button className="btn-primary h-11 shrink-0" disabled={busy||!ready||!text.trim()}>إرسال</button>
        </form>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500">
          <p>Enter للإرسال · Shift + Enter لسطر جديد · المحادثات محفوظة على هذا المتصفح.</p>
          <button type="button" onClick={()=>{setVoiceReplies(v=>{if(v&&"speechSynthesis" in window)window.speechSynthesis.cancel();return !v;});}} className="hover:text-white">{voiceReplies?"🔊 الرد الصوتي مفعّل":"🔇 الرد الصوتي متوقف"}</button>
        </div>
      </section>
    </div>
  </div>;
}
