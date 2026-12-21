"use client";
import { useState } from "react";
import { CATEGORIES, type Memory, type MemoryInput } from "@/lib/store";
import { Icon } from "./Icon";
import { Modal } from "./Modal";

export const CAT_STYLE: Record<string, string> = {
  Ideas: "bg-violet/20 text-violet", Work: "bg-volt/20 text-volt",
  Personal: "bg-fuchsia-400/20 text-fuchsia-300", Learning: "bg-emerald-400/20 text-emerald-300",
};

export function fmt(ts: number) {
  const date = new Date(ts);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function MemoryCard({ m, onEdit, onDelete, onTag }: { m: Memory; onEdit: (m: Memory) => void; onDelete: (m: Memory) => void; onTag?: (t: string) => void }) {
  const tags = Array.isArray(m.tags) ? m.tags : [];
  return (
    <li className="glass group flex flex-col rounded-2xl p-5 transition-colors hover:border-violet/40">
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-display font-semibold">{m.title}</h3>
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs ${CAT_STYLE[m.category] ?? "bg-white/10 text-mist"}`}>{m.category}</span>
      </div>
      <p className="mt-2 line-clamp-4 flex-1 whitespace-pre-line text-sm text-mist">{m.content}</p>
      <div className="mt-4 flex flex-wrap items-center gap-1.5">
        {tags.map((t) => <button key={t} onClick={() => onTag?.(t)} className="rounded-md bg-white/5 px-2 py-0.5 text-xs text-mist hover:text-white">#{t}</button>)}
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs text-zinc-500">
        <time>{fmt(m.updatedAt)}</time>
        <span className="flex gap-1">
          <button onClick={() => onEdit(m)} aria-label={`Edit ${m.title}`} className="rounded-lg p-1.5 text-mist hover:bg-white/10 hover:text-white"><Icon name="edit" size={16} /></button>
          <button onClick={() => onDelete(m)} aria-label={`Delete ${m.title}`} className="rounded-lg p-1.5 text-mist hover:bg-red-500/15 hover:text-red-400"><Icon name="trash" size={16} /></button>
        </span>
      </div>
    </li>
  );
}

export function MemoryDialog({ open, memory, onClose, onSave }: { open: boolean; memory: Memory | null; onClose: () => void; onSave: (i: MemoryInput) => void | Promise<void> }) {
  const [form, setForm] = useState({ title: memory?.title ?? "", content: memory?.content ?? "", category: memory?.category ?? CATEGORIES[0], tags: Array.isArray(memory?.tags) ? memory.tags.join(", ") : "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;
    if (!form.title.trim() || !form.content.trim()) return setError("Add a title and some content.");
    const tags = Array.from(new Set(form.tags.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean)));
    setError(""); setSaving(true);
    try { await onSave({ title: form.title.trim(), content: form.content.trim(), category: form.category, tags }); }
    catch { setError("Could not save this memory. Your text is still here; please try again."); }
    finally { setSaving(false); }
  }
  return (
    <Modal open={open} onClose={() => { if (!saving) onClose(); }} title={memory ? "Edit memory" : "New memory"}>
      <form onSubmit={submit} className="space-y-3">
        <label className="block text-sm">Title<input autoFocus className="field mt-1.5" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
        <label className="block text-sm">Content<textarea rows={5} className="field mt-1.5" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} /></label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">Category
            <select className="field mt-1.5" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          </label>
          <label className="block text-sm">Tags<input className="field mt-1.5" placeholder="launch, security" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} /></label>
        </div>
        {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} disabled={saving} className="btn-ghost">Cancel</button>
          <button disabled={saving} className="btn-primary">{saving ? "Saving…" : memory ? "Save changes" : "Save memory"}</button>
        </div>
      </form>
    </Modal>
  );
}

export function ConfirmDelete({ memory, onCancel, onConfirm }: { memory: Memory | null; onCancel: () => void; onConfirm: () => void }) {
  return (
    <Modal open={!!memory} onClose={onCancel} title="Delete this memory?">
      <p className="text-sm text-mist">“{memory?.title}” will be removed permanently. This cannot be undone.</p>
      <div className="mt-5 flex justify-end gap-2">
        <button onClick={onCancel} autoFocus className="btn-ghost">Cancel</button>
        <button onClick={onConfirm} className="btn rounded-full bg-red-500 text-white hover:bg-red-400">Delete memory</button>
      </div>
    </Modal>
  );
}
