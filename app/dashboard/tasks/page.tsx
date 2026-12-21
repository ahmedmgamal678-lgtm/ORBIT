"use client";
import { useState } from "react";
import { useStore } from "@/lib/store";
import { Icon } from "@/components/dash/Icon";

export default function Tasks() {
  const { ready, tasks, addTask, toggleTask, deleteTask } = useStore();
  const [text, setText] = useState("");
  return (
    <div>
      <h1 className="font-display text-2xl font-semibold">Tasks</h1>
      <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) { addTask(text.trim()); setText(""); } }} className="mt-5 flex gap-2">
        <input className="field" placeholder="Add a task" aria-label="New task" value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn-primary"><Icon name="plus" size={16} />Add</button>
      </form>
      {!ready ? <div className="skeleton mt-5 h-24" aria-busy="true" /> : tasks.length ? (
        <ul className="mt-5 space-y-2">
          {tasks.map((t) => (
            <li key={t.id} className="glass flex items-center gap-3 rounded-xl px-4 py-3">
              <input type="checkbox" checked={t.done} onChange={() => toggleTask(t.id)} aria-label={`Mark "${t.text}" ${t.done ? "open" : "done"}`} className="h-4 w-4 accent-violet" />
              <span className={`flex-1 text-sm ${t.done ? "text-zinc-500 line-through" : ""}`}>{t.text}</span>
              <button onClick={() => deleteTask(t.id)} aria-label={`Delete task ${t.text}`} className="rounded-lg p-1.5 text-mist hover:bg-red-500/15 hover:text-red-400"><Icon name="trash" size={16} /></button>
            </li>
          ))}
        </ul>
      ) : <div className="mt-6 rounded-3xl border border-dashed border-white/15 p-8 text-center text-sm text-mist">No tasks yet. Add the first thing you need to do.</div>}
    </div>
  );
}
