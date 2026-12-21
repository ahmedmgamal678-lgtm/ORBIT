"use client";
import { useMemo } from "react";
import Link from "next/link";
import { useStore } from "@/lib/store";

export default function Knowledge() {
  const { ready, memories } = useStore();
  const { tags, links } = useMemo(() => {
    const count = new Map<string, number>();
    memories.forEach((m) => m.tags.forEach((t) => count.set(t, (count.get(t) ?? 0) + 1)));
    const pairs: { a: string; b: string; shared: string[] }[] = [];
    for (let i = 0; i < memories.length; i++) for (let j = i + 1; j < memories.length; j++) {
      const shared = memories[i].tags.filter((t) => memories[j].tags.includes(t));
      if (shared.length) pairs.push({ a: memories[i].title, b: memories[j].title, shared });
    }
    return { tags: [...count].sort((x, y) => y[1] - x[1]), links: pairs };
  }, [memories]);

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold">Knowledge</h1>
      <p className="mt-1 text-sm text-mist">Tags and the memories that share them.</p>
      {!ready ? <div className="skeleton mt-5 h-32" aria-busy="true" /> : !tags.length ? (
        <div className="mt-6 rounded-3xl border border-dashed border-white/15 p-8 text-center text-sm text-mist">
          Connections appear when memories share tags. <Link href="/dashboard/memories" className="text-white underline">Add tags to your memories</Link>.
        </div>
      ) : (
        <>
          <h2 className="mb-3 mt-8 font-display text-lg font-semibold">Tags</h2>
          <ul className="flex flex-wrap gap-2">{tags.map(([t, n]) => <li key={t} className="rounded-full border border-white/15 px-3 py-1 text-sm">#{t} <span className="text-zinc-500">{n}</span></li>)}</ul>
          <h2 className="mb-3 mt-8 font-display text-lg font-semibold">Related memories</h2>
          {links.length ? (
            <ul className="space-y-2">{links.map((l, i) => <li key={i} className="glass rounded-xl px-4 py-3 text-sm">{l.a} <span className="text-mist">and</span> {l.b} <span className="text-volt">share {l.shared.map((s) => `#${s}`).join(", ")}</span></li>)}</ul>
          ) : <p className="text-sm text-mist">No two memories share a tag yet.</p>}
        </>
      )}
    </div>
  );
}
