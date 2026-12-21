"use client";
import { useMemo, useState } from "react";
import { CATEGORIES, score, useStore, type Memory } from "@/lib/store";
import { ConfirmDelete, MemoryCard, MemoryDialog } from "./MemoryUI";
import { Icon } from "./Icon";

export function MemoryBrowser({ searchOnly = false }: { searchOnly?: boolean }) {
  const { ready, memories, addMemory, updateMemory, deleteMemory } = useStore();
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("All");
  const [sort, setSort] = useState(searchOnly ? "relevance" : "newest");
  const [editing, setEditing] = useState<Memory | null>(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<Memory | null>(null);

  const safeMemories = Array.isArray(memories) ? memories.filter((m): m is Memory => !!m && typeof m.id === "string" && typeof m.title === "string" && typeof m.content === "string") : [];
  const results = useMemo(() => {
    const rows = safeMemories.filter((m) => cat === "All" || m.category === cat).map((m) => ({ m, s: score(m, query) })).filter((r) => r.s > 0);
    rows.sort((a, b) => {
      if (sort === "relevance" && query) return b.s - a.s;
      if (sort === "oldest") return a.m.createdAt - b.m.createdAt;
      if (sort === "title") return a.m.title.localeCompare(b.m.title);
      return b.m.updatedAt - a.m.updatedAt;
    });
    return rows.map((r) => r.m);
  }, [safeMemories, query, cat, sort]);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold">{searchOnly ? "Search" : "Memories"}</h1>
        {!searchOnly && <button onClick={() => setCreating(true)} className="btn-primary"><Icon name="plus" size={16} />New memory</button>}
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <div className="relative min-w-[14rem] flex-1">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500"><Icon name="search" size={16} /></span>
          <input type="search" autoFocus={searchOnly} className="field pl-10" placeholder="Search titles, content and tags" aria-label="Search memories" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <select className="field w-auto" aria-label="Filter by category" value={cat} onChange={(e) => setCat(e.target.value)}>
          {["All", ...CATEGORIES].map((c) => <option key={c} value={c}>{c === "All" ? "All categories" : c}</option>)}
        </select>
        <select className="field w-auto" aria-label="Sort memories" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="relevance">Most relevant</option><option value="newest">Recently updated</option><option value="oldest">Oldest first</option><option value="title">Title A–Z</option>
        </select>
      </div>
      <p className="mt-4 text-sm text-mist" aria-live="polite">{ready ? `${results.length} of ${safeMemories.length} memories` : "Loading memories…"}</p>
      {!ready ? (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2" aria-busy="true">{[0, 1, 2, 3].map((i) => <li key={i} className="skeleton h-40" />)}</ul>
      ) : results.length ? (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2">
          {results.map((m) => <MemoryCard key={m.id} m={m} onEdit={setEditing} onDelete={setDeleting} onTag={setQuery} />)}
        </ul>
      ) : (
        <div className="mt-6 rounded-3xl border border-dashed border-white/15 p-10 text-center">
          <p className="font-display text-lg font-semibold">{safeMemories.length ? "No memories match" : "No memories yet"}</p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-mist">{safeMemories.length ? "Try different words, or clear the category filter." : "Save your first note, idea or fact. ORBIT will keep it searchable."}</p>
          {!safeMemories.length && !searchOnly && <button onClick={() => setCreating(true)} className="btn-primary mt-5"><Icon name="plus" size={16} />Create your first memory</button>}
          {!!safeMemories.length && <button onClick={() => { setQuery(""); setCat("All"); }} className="btn-ghost mt-5">Clear filters</button>}
        </div>
      )}
      <MemoryDialog key={creating ? "new" : editing?.id ?? "closed"} open={creating || !!editing} memory={editing} onClose={() => { setCreating(false); setEditing(null); }}
        onSave={async (i) => { if (editing) await updateMemory(editing.id, i); else await addMemory(i); setCreating(false); setEditing(null); }} />
      <ConfirmDelete memory={deleting} onCancel={() => setDeleting(null)} onConfirm={() => { if (deleting) deleteMemory(deleting.id); setDeleting(null); }} />
    </div>
  );
}
