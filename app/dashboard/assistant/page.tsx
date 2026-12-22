"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";

type Msg = { id: string; role: "user" | "assistant"; text: string; sources?: string[] };
type Chat = { id: string; title: string; updatedAt: number; messages: Msg[] };
const STORAGE_KEY = "orbit-assistant-chats-v1";
const MODES = [
  {id:"game",name:"Game Mode",ar:"الألعاب",desc:"استراتيجيات الألعاب، الإعدادات، والتقدم داخل اللعبة."},
  {id:"work",name:"Work Mode",ar:"الشغل",desc:"خطط العمل، ترتيب المهام، كتابة المستندات ومتابعة المشاريع."},
  {id:"free",name:"Free Mode",ar:"الجهاز",desc:"مساعدة عامة في استخدام الجهاز وتشخيص المشاكل بإرشادات واضحة."},
  {id:"personal",name:"Personal Mode",ar:"الشخصي",desc:"تنظيم اليوم، التعلم، العادات، والأهداف الشخصية."},
  {id:"business",name:"Business Mode",ar:"الأعمال",desc:"تخطيط المشاريع، التسويق، العملاء، وتحليل الأفكار التجارية."},
] as const;
type ToolInfo = { id: string; label: string; description: string; risk: "read" | "write" | "external"; confirmationRequired: boolean; available: boolean; execution: "proposal_only" };
const welcome: Msg = { id: "welcome", role: "assistant", text: "أنا ORBIT، مساعدك الشخصي. احكيلي محتاج تعمل إيه، ونرتّبها خطوة بخطوة. أقدر أبحث في ذكرياتك وأساعدك تخطط وتحوّل كلامك لمهام." };

const DB_NAME = "orbit-local-data";
const DB_VERSION = 1;
const CHAT_STORE = "assistant-chats";

function openLocalDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) { reject(new Error("IndexedDB غير متاح")); return; }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(CHAT_STORE)) db.createObjectStore(CHAT_STORE, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("تعذر فتح التخزين المحلي"));
  });
}
async function readChats(): Promise<Chat[]> {
  try {
    const db = await openLocalDB();
    const saved = await new Promise<Chat[]>((resolve, reject) => {
      const request = db.transaction(CHAT_STORE, "readonly").objectStore(CHAT_STORE).getAll();
      request.onsuccess = () => resolve(request.result as Chat[]);
      request.onerror = () => reject(request.error);
    });
    db.close();
    if (saved.length) return saved.sort((a, b) => b.updatedAt - a.updatedAt);
    // One-time migration: preserve existing browser-local conversations.
    const legacy = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    const valid = Array.isArray(legacy) ? legacy.filter((x): x is Chat => x && typeof x.id === "string" && Array.isArray(x.messages)) : [];
    if (valid.length) await writeChats(valid);
    return valid;
  } catch {
    try {
      const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(value) ? value.filter((x) => x && typeof x.id === "string" && Array.isArray(x.messages)) : [];
    } catch { return []; }
  }
}
async function writeChats(chats: Chat[]): Promise<void> {
  const db = await openLocalDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(CHAT_STORE, "readwrite");
    const store = tx.objectStore(CHAT_STORE);
    store.clear();
    chats.forEach(chat => store.put(chat));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error("تعذر حفظ المحادثات"));
  });
  db.close();
}
function makeChat(): Chat { return { id: crypto.randomUUID(), title: "محادثة جديدة", updatedAt: Date.now(), messages: [welcome] }; }

export default function Assistant() {
  const { ready } = useStore();
  const [chats,setChats]=useState<Chat[]>([]);
  const [activeId,setActiveId]=useState("");
  const [storageReady,setStorageReady]=useState(false);
  const [storageStatus,setStorageStatus]=useState("جاري تجهيز الحفظ المحلي…");
  const [text,setText]=useState("");
  const [mode,setMode]=useState<(typeof MODES)[number]["id"]>("personal");
  const [toolCatalog,setToolCatalog]=useState<ToolInfo[]>([]);
  const [toolsStatus,setToolsStatus]=useState("جاري تحميل الأدوات...");
  const [busy,setBusy]=useState(false);
  const [listening,setListening]=useState(false);
  const recognition=useRef<any>(null);
  const livePeer=useRef<RTCPeerConnection|null>(null);
  const liveMic=useRef<MediaStream|null>(null);
  const liveEvents=useRef<RTCDataChannel|null>(null);
  const liveAudio=useRef<HTMLAudioElement|null>(null);
  const [liveVoice,setLiveVoice]=useState(false);
  const [liveConnecting,setLiveConnecting]=useState(false);
  const [liveStatus,setLiveStatus]=useState("");
  const end=useRef<HTMLDivElement>(null);
  const active=useMemo(()=>chats.find(c=>c.id===activeId) ?? null,[chats,activeId]);

  useEffect(()=>{ let cancelled=false; void readChats().then(saved=>{ if(cancelled)return; const initial=saved.length?saved:[makeChat()]; setChats(initial); setActiveId(initial[0].id); setStorageStatus("الحفظ المحلي جاهز على هذا الجهاز"); }).catch(()=>{ if(cancelled)return; const initial=[makeChat()]; setChats(initial); setActiveId(initial[0].id); setStorageStatus("تعذر فتح التخزين المحلي؛ المحادثات الجديدة مؤقتة"); }).finally(()=>{if(!cancelled)setStorageReady(true);}); return ()=>{cancelled=true;}; },[]);
  useEffect(()=>{ if(!storageReady||!chats.length)return; let cancelled=false; void writeChats(chats).then(()=>{if(!cancelled)setStorageStatus("تم الحفظ على هذا الجهاز");}).catch(()=>{if(!cancelled){setStorageStatus("تعذر الحفظ المحلي؛ تأكد من مساحة المتصفح");try{localStorage.setItem(STORAGE_KEY,JSON.stringify(chats));}catch{}}}); return ()=>{cancelled=true;}; },[chats,storageReady]);
  useEffect(()=>{end.current?.scrollIntoView({block:"end",behavior:"smooth"})},[active?.messages,busy]);
  useEffect(()=>{let cancelled=false;setToolsStatus("جاري تحميل الأدوات...");void fetch(`/api/tools?mode=${mode}`,{cache:"no-store"}).then(async response=>{const data=await response.json();if(!response.ok)throw new Error(data.error||"تعذر تحميل الأدوات");if(!cancelled){setToolCatalog(Array.isArray(data.tools)?data.tools:[]);setToolsStatus(data.executionEnabled?"الأدوات متاحة":"الأدوات للعرض والتجهيز فقط — التنفيذ غير مفعّل بعد");}}).catch(error=>{if(!cancelled)setToolsStatus(error instanceof Error?error.message:"تعذر تحميل الأدوات");});return()=>{cancelled=true;}},[mode]);
  useEffect(()=>()=>{recognition.current?.stop(); liveEvents.current?.close(); livePeer.current?.close(); liveMic.current?.getTracks().forEach(track=>track.stop());},[]);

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
  function stopLiveVoice(){
    liveEvents.current?.close(); liveEvents.current=null;
    livePeer.current?.close(); livePeer.current=null;
    liveMic.current?.getTracks().forEach(track=>track.stop()); liveMic.current=null;
    if(liveAudio.current)liveAudio.current.srcObject=null;
    setLiveVoice(false);setLiveStatus("تم إنهاء المحادثة الصوتية.");
  }

  async function startLiveVoice(){
    if(liveVoice||liveConnecting)return;
    setLiveConnecting(true);
    if(!navigator.mediaDevices?.getUserMedia||!window.RTCPeerConnection){
      setLiveStatus("المتصفح لا يدعم الاتصال الصوتي المباشر. افتح ORBIT من متصفح حديث وباتصال آمن.");setLiveConnecting(false);return;
    }
    let peer:RTCPeerConnection|null=null;
    try{
      setLiveStatus("بنطلب إذن الميكروفون...");
      const mic=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
      liveMic.current=mic;
      peer=new RTCPeerConnection();livePeer.current=peer;
      peer.ontrack=(event)=>{
        if(!liveAudio.current)return;
        liveAudio.current.srcObject=event.streams[0]??new MediaStream([event.track]);
        void liveAudio.current.play().catch(()=>setLiveStatus("الاتصال جاهز. اضغط تشغيل الصوت لو المتصفح منع التشغيل التلقائي."));
      };
      mic.getAudioTracks().forEach(track=>peer!.addTrack(track,mic));
      const channel=peer.createDataChannel("oai-events");liveEvents.current=channel;
      channel.onopen=()=>{
        const recent=(chats.find(chat=>chat.id===activeId)?.messages??[]).filter(message=>message.id!=="welcome").slice(-8).map(message=>`${message.role==="user"?"User":"ORBIT"}: ${message.text}`).join("\\n");
        channel.send(JSON.stringify({type:"session.update",session:{instructions:`You are ORBIT in ${MODES.find(item=>item.id===mode)?.name} (${mode}) mode. Speak naturally in Egyptian Arabic when the user speaks Arabic, otherwise match their language. Be conversational and concise, allow interruptions, and never claim actions you did not complete. ${recent ? `Recent chat context:\\n${recent}` : ""}`}}));
      };
      channel.onmessage=(message)=>{
        try{
          const event=JSON.parse(message.data);
          const transcript=typeof event.transcript==="string"?event.transcript.trim():"";
          if(!transcript)return;
          if(event.type==="conversation.item.input_audio_transcription.completed"){
            const msg:Msg={id:crypto.randomUUID(),role:"user",text:transcript};
            appendLiveTranscript("user",transcript);
          }else if(event.type==="response.output_audio_transcript.done"){
            const msg:Msg={id:crypto.randomUUID(),role:"assistant",text:transcript};
            appendLiveTranscript("assistant",transcript);
          }
        }catch{/* Ignore non-JSON transport events. */}
      };
      setLiveStatus("جاري إنشاء اتصال صوتي مباشر...");
      const offer=await peer.createOffer();await peer.setLocalDescription(offer);
      const connection = livePeer.current;
      if(!connection) throw new Error("تعذر إنشاء اتصال الصوت.");
      if(connection.iceGatheringState!=="complete"){
        await new Promise<void>((resolve,reject)=>{
          const timer=window.setTimeout(()=>{connection.removeEventListener("icegatheringstatechange",changed);reject(new Error("انتهت مهلة تجهيز الاتصال."));},12000);
          const changed=()=>{if(connection.iceGatheringState==="complete"){window.clearTimeout(timer);connection.removeEventListener("icegatheringstatechange",changed);resolve();}};
          connection.addEventListener("icegatheringstatechange",changed);changed();
        });
      }
      const sdp=peer.localDescription?.sdp;if(!sdp)throw new Error("تعذر تجهيز الاتصال الصوتي.");
      const response=await fetch("/api/assistant/voice",{method:"POST",headers:{"Content-Type":"application/sdp"},body:sdp});
      if(!response.ok){let error="تعذر بدء الصوت المباشر.";try{const data=await response.json();error=data.error||error;}catch{}throw new Error(error);}
      const answer=await response.text();
      await peer.setRemoteDescription({type:"answer",sdp:answer});
      setLiveVoice(true);setLiveStatus("ORBIT متصل — اتكلم بشكل طبيعي، وتقدر تقاطعه.");
    }catch(error){
      peer?.close();livePeer.current=null;
      liveMic.current?.getTracks().forEach(track=>track.stop());liveMic.current=null;
      liveEvents.current?.close();liveEvents.current=null;
      setLiveVoice(false);setLiveStatus(error instanceof Error?error.message:"فشل الاتصال الصوتي.");
    } finally { setLiveConnecting(false); }
  }

  function appendLiveTranscript(role:"user"|"assistant",transcript:string){
    const msg:Msg={id:crypto.randomUUID(),role,text:transcript};
    setChats(old=>old.map(chat=>chat.id===activeId?{...chat,messages:[...chat.messages,msg],updatedAt:Date.now()}:chat));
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
      const response=await fetch("/api/assistant",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({question,mode,history:[...prior,userMessage].map(m=>({role:m.role,text:m.text}))})});
      const data=await response.json(); if(!response.ok)throw new Error(data.error||"تعذر الحصول على رد.");
      updateMessages(active.id,[...pending,{id:crypto.randomUUID(),role:"assistant",text:data.answer,sources:data.sources}]);
    }catch(error){updateMessages(active.id,[...pending,{id:crypto.randomUUID(),role:"assistant",text:error instanceof Error?error.message:"حصل خطأ. جرّب تاني."}]);}
    finally{setBusy(false);}
  }

  return <div className="flex min-h-[calc(100vh-8rem)] flex-col gap-4 lg:h-[calc(100vh-4rem)]">
    <audio ref={liveAudio} autoPlay className="hidden" />
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="font-display text-2xl font-semibold">ORBIT Assistant</h1><p className="mt-1 text-sm text-mist">مساعدك الشخصي لتنظيم أفكارك ومهامك ومحادثاتك.</p>{liveStatus?<p className="mt-1 text-xs text-violet-300" role="status">{liveStatus}</p>:null}</div>
      <div className="flex flex-wrap items-center gap-2">
        <button disabled={liveConnecting} onClick={liveVoice?stopLiveVoice:startLiveVoice} className={liveVoice?"rounded-full border border-rose-400/40 px-4 py-2 text-sm text-rose-300":"rounded-full border border-violet-400/40 px-4 py-2 text-sm text-violet-200 hover:bg-violet-400/10"}>{liveVoice?"إنهاء الصوت":liveConnecting?"جاري الاتصال...":"🎙️ محادثة صوتية مباشرة"}</button>
        <button onClick={newChat} className="btn-primary">＋ محادثة جديدة</button>
      </div>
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
        <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5" aria-label="اختيار وضع ORBIT">{MODES.map(item=><button key={item.id} type="button" onClick={()=>setMode(item.id)} aria-pressed={mode===item.id} className={`rounded-xl border px-3 py-2 text-left transition-colors ${mode===item.id?"border-violet-400/60 bg-violet-500/15 text-white":"border-white/10 text-zinc-400 hover:border-white/25 hover:text-white"}`}><span className="block text-xs font-semibold">{item.name}</span><span className="mt-1 block text-[10px] opacity-70">{item.ar}</span></button>)}</div>
        <p className="mb-2 text-xs text-violet-200">{MODES.find(item=>item.id===mode)?.desc}</p>
        <details className="mb-3 rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2">
          <summary className="cursor-pointer text-xs font-medium text-violet-200">أدوات الوضع الحالي ({toolCatalog.length})</summary>
          <p className="mt-2 text-[11px] text-zinc-500">{toolsStatus}</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{toolCatalog.map(tool=><div key={tool.id} className="rounded-lg border border-white/5 px-3 py-2"><p className="text-xs font-medium text-zinc-200">{tool.label}</p><p className="mt-1 text-[10px] leading-5 text-zinc-500">{tool.description}</p><p className="mt-1 text-[10px] text-violet-300">{tool.confirmationRequired?"يتطلب تأكيدًا":"قراءة فقط"} · {tool.available?"متاح":"غير منفّذ بعد"}</p></div>)}</div>
        </details>
        <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/3 -z-10 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-500/20 blur-[110px]" />
        <div className="mb-3 flex items-center justify-between pb-3"><div><p className="font-medium">محادثة ORBIT</p><p className="text-xs text-mist">الوضع الحالي: {MODES.find(item=>item.id===mode)?.name} · السياق الأخير يُرسل مع رسالتك</p></div><span className="h-2 w-2 rounded-full bg-violet-400"/></div>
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
          <p>Enter للإرسال · Shift + Enter لسطر جديد · {storageStatus}</p>
          <span>الصوت المباشر يستخدم الميكروفون فقط أثناء الاتصال.</span>
        </div>
      </section>
    </div>
  </div>;
}
