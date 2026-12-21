"use client";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";

type Provider = "openai" | "anthropic" | "gemini";
type Msg = { id: number; role: "user" | "assistant"; text: string; sources?: string[] };
const labels: Record<Provider,string> = { openai:"OpenAI", anthropic:"Anthropic", gemini:"Google Gemini" };

export default function Assistant() {
  const { ready } = useStore();
  const [msgs,setMsgs]=useState<Msg[]>([{id:0,role:"assistant",text:"Ask me about anything you have saved. I’ll use your memories as context and tell you when they don’t contain the answer."}]);
  const [text,setText]=useState("");
  const [provider,setProvider]=useState<Provider>("openai");
  const [apiKey,setApiKey]=useState("");
  const [busy,setBusy]=useState(false);
  const [gatewayConfigured,setGatewayConfigured]=useState(false);
  const [checkingGateway,setCheckingGateway]=useState(true);
  const end=useRef<HTMLDivElement>(null);
  useEffect(()=>{end.current?.scrollIntoView({block:"end",behavior:"smooth"})},[msgs,busy]);
  useEffect(()=>{
    let active=true;
    fetch("/api/system/status",{cache:"no-store"})
      .then(r=>r.ok?r.json():Promise.reject())
      .then(data=>{if(active)setGatewayConfigured(Boolean(data.aiProvider));})
      .catch(()=>{if(active)setGatewayConfigured(false);})
      .finally(()=>{if(active)setCheckingGateway(false);});
    return ()=>{active=false;};
  },[]);

  async function send(e:React.FormEvent){
    e.preventDefault();
    const question=text.trim();
    if(!question||busy||!ready||(!gatewayConfigured&&!apiKey.trim()))return;
    setMsgs(m=>[...m,{id:Date.now(),role:"user",text:question}]);
    setText("");setBusy(true);
    try{
      const response=await fetch("/api/assistant",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({question,provider,apiKey:gatewayConfigured?"":apiKey.trim()})});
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
      {busy?<p className="text-sm text-mist">Thinking with your saved memories…</p>:null}
      <div ref={end}/>
    </div>
    <form onSubmit={send} className="mt-3 space-y-2">
      {gatewayConfigured ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/5 px-4 py-3 text-xs">
          <span className="text-emerald-300">Vercel AI Gateway connected</span>
          <span className="text-mist">Gemini 2.5 Flash Lite · automatic server authentication</span>
        </div>
      ) : (
        <div className="grid gap-2 sm:grid-cols-[160px_1fr]">
          <select className="field" value={provider} onChange={e=>setProvider(e.target.value as Provider)} aria-label="AI provider">
            {Object.entries(labels).map(([value,label])=><option key={value} value={value}>{label}</option>)}
          </select>
          <input className="field" type="password" autoComplete="off" placeholder={`${labels[provider]} API key (used for this session only)`} aria-label="API key" value={apiKey} onChange={e=>setApiKey(e.target.value)}/>
        </div>
      )}
      <div className="flex gap-2">
        <input className="field" placeholder={ready?"Ask about your memories":"Loading your memories…"} disabled={!ready||busy} aria-label="Message" value={text} onChange={e=>setText(e.target.value)}/>
        <button className="btn-primary disabled:opacity-50" disabled={busy||!ready||checkingGateway||(!gatewayConfigured&&!apiKey.trim())||!text.trim()}>Send</button>
      </div>
      <p className="text-xs text-mist">{gatewayConfigured?"Requests use the project's secured Vercel AI Gateway connection. No key is exposed in the browser.":"Your provider API key is sent securely only to make this request. It is not saved in your account or database."}</p>
    </form>
  </div>;
}
