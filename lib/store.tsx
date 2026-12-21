"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
export type Memory = { id: string; title: string; content: string; category: string; tags: string[]; createdAt: number; updatedAt: number };
export type Task = { id: string; text: string; done: boolean; createdAt: number };
export type MemoryInput = { title: string; content: string; category: string; tags: string[] };
type Toast = { id: number; kind: "success" | "error"; text: string };
export const CATEGORIES = ["Ideas", "Work", "Personal", "Learning"];
export function score(m: Memory, q: string) {
 const words=q.toLowerCase().split(/\\s+/).filter(w=>w.length>1); if(!words.length)return 1;
 const t=m.title.toLowerCase(),c=m.content.toLowerCase(),g=m.tags.join(" ").toLowerCase();
 return words.reduce((s,w)=>s+(t.includes(w)?3:0)+(g.includes(w)?2:0)+(c.includes(w)?1:0),0);
}
function normalizeTask(value: unknown): Task | null {
 if (!value || typeof value !== "object") return null;
 const row = value as Record<string, unknown>;
 if (typeof row.id !== "string" || typeof row.text !== "string") return null;
 const createdAt = typeof row.createdAt === "number" ? row.createdAt : typeof row.createdAt === "string" ? Date.parse(row.createdAt) : Date.now();
 return { id: row.id, text: row.text, done: row.done === true, createdAt: Number.isFinite(createdAt) ? createdAt : Date.now() };
}
function normalizeMemory(value: unknown): Memory | null {
 if (!value || typeof value !== "object") return null;
 const row = value as Record<string, unknown>;
 if (typeof row.id !== "string" || typeof row.title !== "string" || typeof row.content !== "string") return null;
 let tags: unknown = row.tags;
 if (typeof tags === "string") { try { tags = JSON.parse(tags); } catch { tags = []; } }
 const timestamp = (v: unknown) => {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string") { const n = Number(v); if (Number.isFinite(n)) return n; const d = Date.parse(v); if (Number.isFinite(d)) return d; }
  return Date.now();
 };
 return { id: row.id, title: row.title, content: row.content, category: typeof row.category === "string" ? row.category : "Personal", tags: Array.isArray(tags) ? tags.filter((x): x is string => typeof x === "string") : [], createdAt: timestamp(row.createdAt), updatedAt: timestamp(row.updatedAt) };
}
type Store={ready:boolean;memories:Memory[];tasks:Task[];toasts:Toast[];
 addMemory:(i:MemoryInput)=>Promise<void>;updateMemory:(id:string,i:MemoryInput)=>Promise<void>;deleteMemory:(id:string)=>void;
 addTask:(text:string)=>void;toggleTask:(id:string)=>void;deleteTask:(id:string)=>void;notify:(kind:Toast["kind"],text:string)=>void};
const Ctx=createContext<Store|null>(null);
export function useStore(){const s=useContext(Ctx);if(!s)throw new Error("useStore must be used inside StoreProvider");return s;}
export function StoreProvider({children}:{children:React.ReactNode}){
 const [ready,setReady]=useState(false),[memories,setMemories]=useState<Memory[]>([]),[tasks,setTasks]=useState<Task[]>([]),[toasts,setToasts]=useState<Toast[]>([]);
 const notify=useCallback((kind:Toast["kind"],text:string)=>{const id=Date.now()+Math.random();setToasts(t=>[...t,{id,kind,text}]);setTimeout(()=>setToasts(t=>t.filter(x=>x.id!==id)),4000)},[]);
 const refresh=useCallback(async()=>{try{const [mr,tr]=await Promise.all([fetch("/api/memories"),fetch("/api/tasks")]);if(!mr.ok||!tr.ok)throw new Error("Could not load your data");const [m,t]=await Promise.all([mr.json(),tr.json()]);if(!Array.isArray(m)||!Array.isArray(t))throw new Error("The server returned an invalid data format");setMemories(m.map(normalizeMemory).filter((x): x is Memory => x !== null));setTasks(t.map(normalizeTask).filter((x): x is Task => x !== null));}catch(e){notify("error",e instanceof Error?e.message:"Could not load data");}finally{setReady(true)}},[notify]);
 useEffect(()=>{void refresh()},[refresh]);
 const value=useMemo<Store>(()=>({
  ready,memories,tasks,toasts,notify,
  addMemory:async(i)=>{try{const r=await fetch("/api/memories",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(i)});const data=await r.json().catch(()=>null);if(!r.ok)throw new Error(typeof data?.error==="string"?data.error:"Memory could not be saved");const m=normalizeMemory(data);if(!m)throw new Error("The saved memory returned invalid data");setMemories(p=>[m,...p.filter(x=>x.id!==m.id)]);notify("success","Memory saved")}catch(e){notify("error",e instanceof Error?e.message:"Save failed");throw e}},
  updateMemory:async(id,i)=>{try{const r=await fetch("/api/memories/"+encodeURIComponent(id),{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(i)});if(!r.ok)throw new Error("Changes could not be saved");setMemories(p=>p.map(m=>m.id===id?{...m,...i,updatedAt:Date.now()}:m));notify("success","Changes saved")}catch(e){notify("error",e instanceof Error?e.message:"Save failed");throw e}},
  deleteMemory:(id)=>{void (async()=>{try{const r=await fetch("/api/memories/"+encodeURIComponent(id),{method:"DELETE"});if(!r.ok)throw new Error("Memory could not be deleted");setMemories(p=>p.filter(m=>m.id!==id));notify("success","Memory deleted")}catch(e){notify("error",e instanceof Error?e.message:"Delete failed")}})()},
  addTask:(text)=>{void (async()=>{try{const r=await fetch("/api/tasks",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text})});if(!r.ok)throw new Error("Task could not be added");const t=await r.json();setTasks(p=>[t,...p]);notify("success","Task added")}catch(e){notify("error",e instanceof Error?e.message:"Add failed")}})()},
  toggleTask:(id)=>{const old=tasks.find(t=>t.id===id);if(!old)return;setTasks(p=>p.map(t=>t.id===id?{...t,done:!t.done}:t));void fetch("/api/tasks/"+encodeURIComponent(id),{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({done:!old.done})}).then(r=>{if(!r.ok)throw new Error();}).catch(()=>{setTasks(p=>p.map(t=>t.id===id?{...t,done:old.done}:t));notify("error","Task update failed")})},
  deleteTask:(id)=>{void (async()=>{try{const r=await fetch("/api/tasks/"+encodeURIComponent(id),{method:"DELETE"});if(!r.ok)throw new Error("Task could not be deleted");setTasks(p=>p.filter(t=>t.id!==id));notify("success","Task deleted")}catch(e){notify("error",e instanceof Error?e.message:"Delete failed")}})()}
 }),[ready,memories,tasks,toasts,notify]);
 return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
