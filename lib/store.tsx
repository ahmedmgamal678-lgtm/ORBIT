"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type Memory = { id: string; title: string; content: string; category: string; tags: string[]; createdAt: number; updatedAt: number };
export type Task = { id: string; text: string; done: boolean; createdAt: number };
export type MemoryInput = { title: string; content: string; category: string; tags: string[] };
type Toast = { id: number; kind: "success" | "error"; text: string };

export const CATEGORIES = ["Ideas", "Work", "Personal", "Learning"];

export function score(m: Memory, q: string) {
  const words = q.toLowerCase().split(/\s+/).filter((w) => w.length > 1);
  if (!words.length) return 1;
  const t = m.title.toLowerCase(), c = m.content.toLowerCase(), g = m.tags.join(" ").toLowerCase();
  return words.reduce((s, w) => s + (t.includes(w) ? 3 : 0) + (g.includes(w) ? 2 : 0) + (c.includes(w) ? 1 : 0), 0);
}

type Store = {
  ready: boolean; memories: Memory[]; tasks: Task[]; toasts: Toast[];
  addMemory: (i: MemoryInput) => void; updateMemory: (id: string, i: MemoryInput) => void; deleteMemory: (id: string) => void;
  addTask: (text: string) => void; toggleTask: (id: string) => void; deleteTask: (id: string) => void;
  notify: (kind: Toast["kind"], text: string) => void;
};
const Ctx = createContext<Store | null>(null);
export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore must be used inside StoreProvider");
  return s;
}

function load<T>(key: string): T[] {
  try { const raw = localStorage.getItem(key); return raw ? (JSON.parse(raw) as T[]) : []; } catch { return []; }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    setMemories(load<Memory>("orbit.memories"));
    setTasks(load<Task>("orbit.tasks"));
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem("orbit.memories", JSON.stringify(memories)); localStorage.setItem("orbit.tasks", JSON.stringify(tasks)); }
    catch { /* storage full or blocked: data stays in memory for this session */ }
  }, [ready, memories, tasks]);

  const notify = useCallback((kind: Toast["kind"], text: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, kind, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000);
  }, []);

  const value = useMemo<Store>(() => ({
    ready, memories, tasks, toasts, notify,
    addMemory: (i) => { setMemories((p) => [{ id: crypto.randomUUID(), ...i, createdAt: Date.now(), updatedAt: Date.now() }, ...p]); notify("success", "Memory saved"); },
    updateMemory: (id, i) => { setMemories((p) => p.map((m) => (m.id === id ? { ...m, ...i, updatedAt: Date.now() } : m))); notify("success", "Changes saved"); },
    deleteMemory: (id) => { setMemories((p) => p.filter((m) => m.id !== id)); notify("success", "Memory deleted"); },
    addTask: (text) => { setTasks((p) => [{ id: crypto.randomUUID(), text, done: false, createdAt: Date.now() }, ...p]); notify("success", "Task added"); },
    toggleTask: (id) => setTasks((p) => p.map((t) => (t.id === id ? { ...t, done: !t.done } : t))),
    deleteTask: (id) => { setTasks((p) => p.filter((t) => t.id !== id)); notify("success", "Task deleted"); },
  }), [ready, memories, tasks, toasts, notify]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
