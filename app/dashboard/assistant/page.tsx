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

  function detectRequestedMode(question:string):(typeof MODES)[number]["id"]|null {
    const value=question.toLowerCase();
    if(!/(ادخل|دخلني|حوّلني|حولني|switch|enter|change).{0,24}(مود|mode)|مود|mode/.test(value)) return null;
    if(/game|الألعاب|الالعاب|الجيم/.test(value)) return "game";
    if(/work|الشغل|العمل/.test(value)) return "work";
    if(/free|الجهاز|حر/.test(value)) return "free";
    if(/personal|الشخصي|شخصي/.test(value)) return "personal";
    if(/business|الأعمال|الاعمال|بيزنس/.test(value)) return "business";
    return null;
  }
  async function send(e:React.FormEvent){
    e.preventDefault(); const question=text.trim();
    if(!question||busy||!ready||!active)return;
    const requestedMode=detectRequestedMode(question); const activeMode=requestedMode??mode;
    if(requestedMode)setMode(requestedMode);
    const userMessage:Msg={id:crypto.randomUUID(),role:"user",text:question};
    const prior=active.messages.filter(m=>m.id!=="welcome").slice(-12);
    const pending=[...active.messages,userMessage];
    updateMessages(active.id,pending); setText(""); setBusy(true);
    try{
      const response=await fetch("/api/assistant",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({question,mode:activeMode,history:[...prior,userMessage].map(m=>({role:m.role,text:m.text}))})});
      const data=await response.json(); if(!response.ok)throw new Error(data.error||"تعذر الحصول على رد.");
      updateMessages(active.id,[...pending,{id:crypto.randomUUID(),role:"assistant",text:data.answer,sources:data.sources}]);
    }catch(error){updateMessages(active.id,[...pending,{id:crypto.randomUUID(),role:"assistant",text:error instanceof Error?error.message:"حصل خطأ. جرّب تاني."}]);}
    finally{setBusy(false);}
  }

  return <div className="flex h-[100dvh] min-h-[600px] w-full overflow-hidden bg-[#0b0b0c] text-white">
    <audio ref={liveAudio} autoPlay className="hidden" />
    <aside className="hidden w-[260px] shrink-0 flex-col border-r border-white/[0.07] bg-[#111113] md:flex">
      <div className="flex items-center justify-between px-5 py-5"><b className="text-lg">ORBIT</b><span className="text-xl text-violet-300">✧</span></div>
      <button onClick={newChat} className="mx-3 mb-4 rounded-xl border border-white/10 px-3 py-3 text-left text-sm hover:bg-white/[0.06]">＋ محادثة جديدة</button>
      <p className="px-4 pb-2 text-xs text-zinc-500">محادثاتك</p>
      <div className="min-h-0 flex-1 space-y-1 overflow-y-auto px-2">{chats.map(c=><div key={c.id} className={`group flex rounded-lg ${c.id===activeId?"bg-white/[0.07] text-white":"text-zinc-400 hover:bg-white/[0.04]"}`}><button onClick={()=>setActiveId(c.id)} className="min-w-0 flex-1 truncate px-3 py-2.5 text-left text-sm">{c.title}</button><button onClick={()=>removeChat(c.id)} aria-label="حذف المحادثة" className="px-2 opacity-0 group-hover:opacity-100">×</button></div>)}</div>
      <p className="border-t border-white/[0.07] px-4 py-3 text-[11px] text-zinc-600">{storageStatus}</p>
    </aside>
    <section className="flex min-w-0 flex-1 flex-col">
      <header className="flex h-[60px] shrink-0 items-center justify-between border-b border-white/[0.07] px-5"><span className="text-sm text-zinc-400 md:hidden">ORBIT</span><span className="hidden text-sm text-zinc-400 md:block">مساعدك الشخصي</span><button onClick={newChat} className="rounded-lg px-3 py-2 text-sm text-zinc-300 hover:bg-white/[0.06] md:hidden">＋ محادثة جديدة</button></header>
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="mx-auto flex w-full max-w-[850px] flex-1 flex-col overflow-y-auto px-4 pb-8 pt-9 sm:px-8" role="log" aria-live="polite">
          <div className="flex-1 space-y-8">{(active?.messages??[]).map(m=><div key={m.id} className={m.role==="user"?"flex justify-end":"flex justify-start"}>{m.role==="user"?<p className="max-w-[82%] rounded-3xl bg-[#29292d] px-5 py-3 text-[15px] leading-7 whitespace-pre-wrap">{m.text}</p>:<div className="w-full max-w-[780px] py-1 text-[15px] leading-8"><div className="mb-2 flex items-center gap-2 text-xs font-semibold text-violet-200"><span className="grid h-6 w-6 place-items-center rounded-full bg-violet-500/15">✧</span>ORBIT</div><p className="whitespace-pre-wrap">{m.text}</p>{m.sources?.length?<p className="mt-3 text-xs text-zinc-500">المصادر: {m.sources.join("، ")}</p>:null}</div>}</div>)}{busy?<p className="text-sm text-zinc-400">ORBIT بيفكر…</p>:null}<div ref={end}/></div>
        </div>
        <div className="shrink-0 px-4 pb-5 sm:px-8"><div className="mx-auto max-w-[850px]">
          <form onSubmit={send} className="flex items-end gap-2 rounded-[26px] border border-white/[0.12] bg-[#202023] p-2 shadow-xl focus-within:border-violet-400/50">
            <button type="button" onClick={toggleVoiceInput} disabled={!ready||busy} aria-label="التحدث" className={`grid h-10 w-10 shrink-0 place-items-center rounded-full hover:bg-white/10 ${listening?"text-red-400":"text-zinc-300"}`}>{listening?"■":"🎙"}</button>
            <textarea className="max-h-48 min-h-11 flex-1 resize-none bg-transparent px-2 py-2.5 text-[15px] leading-6 outline-none placeholder:text-zinc-500" rows={1} placeholder={ready?"اكتب رسالتك إلى ORBIT…":"جاري تحميل بياناتك…"} disabled={!ready||busy} value={text} onChange={e=>setText(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();e.currentTarget.form?.requestSubmit();}}} aria-label="رسالتك"/>
            <button className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-violet-600 text-xl hover:bg-violet-500 disabled:opacity-40" aria-label="إرسال" disabled={busy||!ready||!text.trim()}>↑</button>
          </form>
          <div className="mt-2 flex flex-wrap items-center justify-center gap-3 text-xs text-zinc-500"><button disabled={liveConnecting} onClick={liveVoice?stopLiveVoice:startLiveVoice} className={liveVoice?"rounded-full px-3 py-1.5 text-rose-300":"rounded-full px-3 py-1.5 text-zinc-400 hover:bg-white/[0.06] hover:text-white"}>{liveVoice?"إنهاء المحادثة الصوتية":liveConnecting?"جاري الاتصال الصوتي…":"🎧 محادثة صوتية مباشرة"}</button>{liveStatus?<span role="status" className="text-violet-300">{liveStatus}</span>:<span>Enter للإرسال · Shift + Enter لسطر جديد</span>}</div>
        </div></div>
      </div>
    </section>
  </div>;
}
