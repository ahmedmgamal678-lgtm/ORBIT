import Link from "next/link";
import { plans } from "@/lib/content";

export function Pricing() {
  return (
    <div className="grid gap-5 md:grid-cols-3">
      {plans.map((p) => (
        <div key={p.name} className={`glass flex flex-col p-7 ${p.featured ? "rounded-[2rem] border-violet/60 shadow-[0_0_60px_-15px_rgba(139,92,246,0.6)]" : "rounded-2xl"}`}>
          <h3 className="font-display text-lg font-semibold">{p.name}</h3>
          <p className="mt-4 font-display text-4xl font-semibold">{p.price}</p>
          <p className="mt-1 text-sm text-mist">{p.note}</p>
          <ul className="mt-6 flex-1 space-y-2.5 text-sm text-zinc-300">
            {p.items.map((i) => (<li key={i} className="flex gap-2"><span className="text-volt">✓</span>{i}</li>))}
          </ul>
          <Link href="/register" className={`mt-8 ${p.featured ? "btn-primary" : "btn-ghost"}`}>{p.cta}</Link>
        </div>
      ))}
    </div>
  );
}
