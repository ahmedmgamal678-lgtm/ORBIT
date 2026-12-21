"use client";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { CAT_STYLE, fmt } from "@/components/dash/MemoryUI";

export default function Overview() {
  const { ready, memories, tasks } = useStore();
  const open = tasks.filter((t) => !t.done).length;
  const recent = [...memories].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 4);
  const stats = [
    { label: "Memories", value: memories.length, href: "/dashboard/memories" },
    { label: "Open tasks", value: open, href: "/dashboard/tasks" },
    { label: "Tags in use", value: new Set(memories.flatMap((m) => m.tags)).size, href: "/dashboard/knowledge" },
  ];
  return (
    <div>
      <h1 className="font-display text-2xl font-semibold">Overview</h1>
      <div className="mt-5 grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <Link key={s.label} href={s.href} className="glass rounded-2xl p-5 transition-colors hover:border-violet/40">
            <p className="text-sm text-mist">{s.label}</p>
            <p className="mt-2 font-display text-3xl font-semibold">{ready ? s.value : "–"}</p>
          </Link>
        ))}
      </div>
      <h2 className="mb-3 mt-10 font-display text-lg font-semibold">Recently updated</h2>
      {!ready ? <div className="skeleton h-28" aria-busy="true" /> : recent.length ? (
        <ul className="space-y-3">
          {recent.map((m) => (
            <li key={m.id} className="glass flex items-center justify-between gap-3 rounded-xl px-4 py-3">
              <span><b className="font-medium">{m.title}</b><span className="ml-3 text-xs text-zinc-500">{fmt(m.updatedAt)}</span></span>
              <span className={`rounded-full px-2.5 py-1 text-xs ${CAT_STYLE[m.category] ?? "bg-white/10"}`}>{m.category}</span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-3xl border border-dashed border-white/15 p-8 text-center text-sm text-mist">
          Nothing saved yet. <Link href="/dashboard/memories" className="text-white underline">Create your first memory</Link>.
        </div>
      )}
    </div>
  );
}
