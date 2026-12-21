"use client";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";

type Msg = { id: number; role: "user" | "assistant"; text: string; sources?: string[] };

export default function Assistant() {
  const { ready } = useStore();
  const [msgs,setMsgs]=useState<Msg[]>([{id:0,role:"assistant",text:"Ask me about anything you have saved. I’ll search your memories and show the most relevant results."}]);
  const [text,setText]=useState("");
  const [busy,setBusy]=useState(false);
  const end=useRef<HTMLDivElement>(null);

  useEffect(()=>{end.current?.scrollIntoView({block:"end",behavior:"smooth"})},[msgs,busy]);

  async function send(e:React.FormEvent){
    e.preventDefault();
    const question=text.trim();
    if(!question||busy||!ready)return;
    setMsgs(m=>[...m,{id:Date.now(),role:"user",text:question}]);
    setText("");setBusy(true);
    try{
      const response=await fetch("/api/assistant",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({question})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"The assistant could not respond.");
      setMsgs(m=>[...m,{id:Date.now()+1,role:"assistant",text:data.answer,sources:data.sources}]);
    }catch(error){
      setMsgs(m=>[...m,{id:Date.now()+1,role:"assistant",text:error instanceof Error?error.message:"Something went wrong. Please try again."}]);
    }finally{setBusy(false)}
  }

  return <div className="flex h-[calc(100vh-8rem)] min-h-[32rem] flex-col lg:h-[calc(100vh-4rem)]">
    <h1 className="font-display text-2xl font-semibold">AI Assistant</h1>
    <p className="mt-1 text-sm text-mist">Ask questions grounded in your saved ORBIT memories.</p>
    <div className="glass mt-4 flex-1 space-y-4 overflow-y-auto rounded-3xl p-4 sm:p-6" role="log" aria-live="polite" aria-label="Conversation">
      {msgs.map(m=><div key={m.id} className={`flex ${m.role==="user"?"justify-end":"justify-start"}`}>
        <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${m.role==="user"?"bg-white/10":"bg-gradient-to-br from-violet/25 to-volt/20"}`}>
          <p className="whitespace-pre-line">{m.text}</p>
          {m.sources?.length?<p className="mt-2 text-xs text-mist">Sources: {m.sources.join(", ")}</p>:null}
          <p className="mt-1 text-[11px] text-zinc-500">{m.role==="user"?"You":"ORBIT"}</p>
        </div>
      </div>)}
      {busy?<p className="text-sm text-mist">Searching your saved memories…</p>:null}
      <div ref={end}/>
    </div>
    <form onSubmit={send} className="mt-3 flex gap-2">
      <input className="field" placeholder={ready?"اكتب رسالتك...":"Loading your memories…"} disabled={!ready||busy} aria-label="Message" value={text} onChange={e=>setText(e.target.value)}/>
      <button className="btn-primary disabled:opacity-50" disabled={busy||!ready||!text.trim()}>Send</button>
    </form>
    <p className="mt-2 text-xs text-mist">تقدر تبعت رسائل وتبحث في ذكرياتك من غير API token.</p>
  </div>;
}
