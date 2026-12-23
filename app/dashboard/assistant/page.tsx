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


function getWebsiteOpenTarget(question:string):{url:string;label:string}|null {
  const match=question.trim().match(/^(?:(?:يا\\s*)?orbit[,،]?\\s*)?(?:من فضلك\\s*)?(?:افتح(?:لي)?|افتح\\s+لي|شغّل|شغل|open|launch)\\s+(.+?)\\s*[.!؟?]*$/i);
  if(!match)return null;
  let target=match[1].trim().replace(/^(?:لي\\s+)?/i,"").replace(/\\s+(?:في تبويب جديد|في تاب جديد|in a new tab)$/i,"").trim();
  const sites:Array<[string,string,string[]]>=[
    ["Google","https://www.google.com",["google","جوجل","غوغل"]],
    ["YouTube","https://www.youtube.com",["youtube","يوتيوب"]],
    ["Gmail","https://mail.google.com",["gmail","جيميل","جى ميل"]],
    ["Google Maps","https://maps.google.com",["google maps","خرائط جوجل","خرائط"]],
    ["Facebook","https://www.facebook.com",["facebook","فيسبوك"]],
    ["Instagram","https://www.instagram.com",["instagram","انستجرام","إنستجرام"]],
    ["TikTok","https://www.tiktok.com",["tiktok","تيك توك"]],
    ["Wikipedia","https://www.wikipedia.org",["wikipedia","ويكيبيديا"]],
    ["GitHub","https://github.com",["github","جيت هاب"]],
    ["Vercel","https://vercel.com",["vercel","فيرسيل"]],
    ["ChatGPT","https://chatgpt.com",["chatgpt","شات جي بي تي"]],
    ["X","https://x.com",["x","تويتر"]],
  ];
  const normalized=target.toLocaleLowerCase().replace(/[،,]+$/,"").trim();
  const known=sites.find(([, ,aliases])=>aliases.includes(normalized));
  if(known)return {label:known[0],url:known[1]};
  try{
    const candidate=/^https:\\/\\//i.test(target)?target:/^[a-z0-9-]+(?:\\.[a-z0-9-]+)+(?:\\/[^\\s]*)?$/i.test(target)?`https://${target}`:"";
    if(candidate){
      const parsed=new URL(candidate);
      if(parsed.protocol==="https:"&&parsed.hostname.includes(".")&&!parsed.username&&!parsed.password)return {label:parsed.hostname,url:parsed.toString()};
    }
  }catch{/* Ignore invalid destinations. */}
  return null;
}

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
    updateMessages(active.id,pending); setText("");
    const website=getWebsiteOpenTarget(question);
    if(website){
      // Open synchronously inside the submit gesture so browsers do not block the new tab.
      window.open(website.url,"_blank","noopener,noreferrer");
      updateMessages(active.id,[...pending,{id:crypto.randomUUID(),role:"assistant",text:`بفتح لك ${website.label} دلوقتي.`}]);
      return;
    }
    setBusy(true);
    try{
      const response=await fetch("/api/assistant",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({question,mode:activeMode,history:[...prior,userMessage].map(m=>({role:m.role,text:m.text}))})});
      const data=await response.json(); if(!response.ok)throw new Error(data.error||"تعذر الحصول على رد.");
      updateMessages(active.id,[...pending,{id:crypto.randomUUID(),role:"assistant",text:data.answer,sources:data.sources}]);
    }catch(error){updateMessages(active.id,[...pending,{id:crypto.randomUUID(),role:"assistant",text:error instanceof Error?error.message:"حصل خطأ. جرّب تاني."}]);}
    finally{setBusy(false);}
  }

  return <div className="orbit-chat relative flex h-[100dvh] min-h-[600px] w-full overflow-hidden bg-[#08080d] text-white">
    <audio ref={liveAudio} autoPlay className="hidden" />
    <div className="pointer-events-none absolute -left-40 -top-48 h-[520px] w-[520px] rounded-full bg-violet-700/10 blur-[120px]" />
    <div className="pointer-events-none absolute -bottom-64 right-[-8rem] h-[560px] w-[560px] rounded-full bg-blue-600/10 blur-[140px]" />
    <aside className="relative z-10 hidden w-[278px] shrink-0 flex-col border-r border-white/[0.08] bg-[#0d0d14]/90 backdrop-blur-2xl md:flex">
      <div className="flex items-center gap-3 px-5 pb-6 pt-6">
        <div className="grid h-10 w-10 place-items-center rounded-2xl border border-violet-300/25 bg-gradient-to-br from-violet-500/25 to-blue-500/10 text-xl text-violet-200 shadow-[0_0_32px_rgba(139,92,246,.18)]">✧</div>
        <div><div className="text-[17px] font-semibold tracking-[.18em]">ORBIT</div><div className="mt-0.5 text-[10px] uppercase tracking-[.22em] text-zinc-500">Your intelligent space</div></div>
      </div>
      <button onClick={newChat} className="mx-4 mb-6 flex items-center justify-center gap-2 rounded-xl border border-violet-300/25 bg-violet-500/[0.12] px-4 py-3 text-sm font-medium text-violet-100 transition hover:border-violet-300/50 hover:bg-violet-500/20"><span className="text-lg">＋</span> محادثة جديدة</button>
      <div className="mb-2 flex items-center justify-between px-5"><p className="text-[10px] font-semibold uppercase tracking-[.2em] text-zinc-500">مساحة العمل</p><span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,.7)]" /></div>
      <div className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3">{chats.map(c=><div key={c.id} className={`group flex items-center rounded-xl border transition ${c.id===activeId?"border-violet-400/20 bg-violet-500/[0.11] text-white":"border-transparent text-zinc-400 hover:border-white/[0.06] hover:bg-white/[0.035]"}`}><button onClick={()=>setActiveId(c.id)} className="min-w-0 flex-1 truncate px-3 py-3 text-left text-[13px]">{c.title}</button><button onClick={()=>removeChat(c.id)} aria-label="حذف المحادثة" className="px-3 text-zinc-600 opacity-0 transition hover:text-rose-300 group-hover:opacity-100">×</button></div>)}</div>
      <div className="mx-4 mb-4 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3"><div className="mb-1 flex items-center gap-2 text-xs font-medium text-zinc-300"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400"/>{storageReady?"التخزين المحلي":"جاري التجهيز"}</div><p className="text-[10px] leading-5 text-zinc-500">{storageStatus}</p></div>
      <div className="border-t border-white/[0.07] px-5 py-3 text-[10px] tracking-wide text-zinc-600">ORBIT · PERSONAL AI WORKSPACE</div>
    </aside>
    <section className="relative z-10 flex min-w-0 flex-1 flex-col">
      <header className="flex min-h-[72px] shrink-0 items-center justify-between border-b border-white/[0.07] bg-[#0b0b12]/65 px-5 backdrop-blur-xl sm:px-8">
        <div className="flex items-center gap-3"><div className="grid h-8 w-8 place-items-center rounded-xl border border-violet-300/20 bg-violet-500/10 text-violet-200 md:hidden">✧</div><div><div className="text-sm font-semibold tracking-[.16em]">ORBIT</div><div className="mt-0.5 text-[10px] text-zinc-500">مساعدك الذكي، في مساحة واحدة</div></div></div>
        <div className="flex items-center gap-2"><span className="hidden text-[10px] uppercase tracking-[.16em] text-zinc-500 sm:inline">ACTIVE MODE</span><span className="rounded-full border border-violet-300/20 bg-violet-500/10 px-3 py-1.5 text-xs text-violet-200">{MODES.find(item=>item.id===mode)?.name}</span><button onClick={newChat} className="ml-1 rounded-xl border border-white/10 px-3 py-2 text-xs text-zinc-300 transition hover:border-violet-300/30 hover:bg-white/[0.05] md:hidden">＋ جديد</button></div>
      </header>
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="mx-auto flex w-full max-w-[980px] flex-1 flex-col overflow-y-auto px-4 pb-8 pt-7 sm:px-8 sm:pt-10" role="log" aria-live="polite">
          <div className="mb-8">
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-[.25em] text-violet-300/70">CHOOSE YOUR ORBIT</p>
            <div className="flex flex-wrap gap-2">{MODES.map(item=><button key={item.id} onClick={()=>setMode(item.id)} className={`rounded-full border px-3.5 py-2 text-xs transition-all ${mode===item.id?"border-violet-300/40 bg-violet-500/15 text-violet-100 shadow-[0_0_22px_rgba(139,92,246,.10)]":"border-white/[0.09] bg-white/[0.025] text-zinc-400 hover:border-white/20 hover:text-zinc-200"}`}>{item.ar}</button>)}</div>
            <p className="mt-2 text-[11px] text-zinc-600">{MODES.find(item=>item.id===mode)?.desc}</p>
          </div>
          <div className="flex-1 space-y-9">{(active?.messages??[]).map((m,index)=><div key={m.id} className={m.role==="user"?"flex justify-end":"flex justify-start"}>{m.role==="user"?<div className="max-w-[84%] rounded-[22px] rounded-br-md border border-white/[0.07] bg-gradient-to-br from-[#252331] to-[#171720] px-5 py-3.5 text-[15px] leading-7 shadow-lg shadow-black/10 whitespace-pre-wrap">{m.text}</div>:<div className="w-full max-w-[820px] py-1 text-[15px] leading-8"><div className="mb-3 flex items-center gap-3"><span className="grid h-8 w-8 place-items-center rounded-xl border border-violet-300/20 bg-gradient-to-br from-violet-500/20 to-blue-500/10 text-violet-200">✧</span><div><div className="text-xs font-semibold tracking-[.12em] text-violet-100">ORBIT</div><div className="text-[10px] text-zinc-600">{index===0?"READY TO ASSIST":"AI RESPONSE"}</div></div></div><p className="whitespace-pre-wrap text-zinc-200">{m.text}</p>{m.sources?.length?<p className="mt-3 border-t border-white/[0.06] pt-3 text-xs text-zinc-500">المصادر: {m.sources.join("، ")}</p>:null}</div>}</div>)}{busy?<div className="flex items-center gap-3 text-sm text-violet-200"><span className="flex gap-1"><i className="h-1.5 w-1.5 animate-pulse rounded-full bg-violet-300"/><i className="h-1.5 w-1.5 animate-pulse rounded-full bg-violet-300 [animation-delay:150ms]"/><i className="h-1.5 w-1.5 animate-pulse rounded-full bg-violet-300 [animation-delay:300ms]"/></span>ORBIT بيفكر…</div>:null}<div ref={end}/></div>
        </div>
        <div className="shrink-0 px-4 pb-5 sm:px-8 sm:pb-7"><div className="mx-auto max-w-[900px]">
          <form onSubmit={send} className="group flex items-end gap-2 rounded-[22px] border border-white/[0.11] bg-[#15151e]/90 px-3 py-2 shadow-[0_18px_70px_rgba(0,0,0,.35)] backdrop-blur-xl transition focus-within:border-violet-400/45 focus-within:shadow-[0_18px_70px_rgba(91,33,182,.12)]">
            <button type="button" onClick={toggleVoiceInput} disabled={!ready||busy} aria-label="التحدث" className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl transition hover:bg-white/[0.07] ${listening?"text-rose-400":"text-zinc-400 hover:text-violet-200"}`}>{listening?"■":"🎙"}</button>
            <textarea className="max-h-36 min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-[15px] leading-6 outline-none placeholder:text-zinc-500" rows={1} placeholder={ready?"اكتب رسالتك إلى ORBIT…":"جاري تحميل بياناتك…"} disabled={!ready||busy} value={text} onChange={e=>setText(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();e.currentTarget.form?.requestSubmit();}}} aria-label="رسالتك"/>
            <button className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-xl shadow-lg shadow-violet-950/40 transition hover:brightness-110 disabled:opacity-35" aria-label="إرسال" disabled={busy||!ready||!text.trim()}>↑</button>
          </form>
          <div className="mt-3 flex min-h-7 flex-wrap items-center justify-center gap-3 text-[11px] text-zinc-500"><button disabled={liveConnecting} onClick={liveVoice?stopLiveVoice:startLiveVoice} className={liveVoice?"rounded-full border border-rose-400/20 bg-rose-400/[0.08] px-3.5 py-1.5 text-rose-300":"rounded-full border border-white/[0.07] px-3.5 py-1.5 text-zinc-400 transition hover:border-violet-300/25 hover:bg-violet-500/[0.06] hover:text-violet-200"}>{liveVoice?"إنهاء المحادثة الصوتية":liveConnecting?"جاري الاتصال الصوتي…":"🎧 محادثة صوتية مباشرة"}</button>{liveStatus?<span role="status" className="text-violet-300">{liveStatus}</span>:null}</div>
        </div></div>
      </div>
    </section>
  </div>;
}
