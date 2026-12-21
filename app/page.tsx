import Link from "next/link";
import { Page } from "@/components/Page";
import { OrbitHero } from "@/components/OrbitHero";
import { Pricing } from "@/components/Pricing";
import { Faq } from "@/components/Faq";
import { features, steps } from "@/lib/content";

export default function Home() {
  return (
    <Page>
      <section data-scroll-reveal className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-10 pt-16 md:grid-cols-2 md:pt-24">
        <div>
          <h1 className="font-display text-4xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">
            Everything you know, within reach.
          </h1>
          <p className="mt-6 max-w-md text-lg text-mist">
            ORBIT stores your notes, ideas and tasks, finds them when you need them, and answers questions from what you have saved.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/register" className="btn-primary">Start free</Link>
            <Link href="/dashboard" className="btn-ghost">Open the demo</Link>
          </div>
        </div>
        <OrbitHero />
      </section>

      <section className="orbit-cinema relative" aria-label="Explore ORBIT in motion">
        <div className="orbit-cinema-sticky">
          <div className="orbit-cinema-copy orbit-cinema-copy-left">
            <span className="orbit-kicker">YOUR WORLD, CONNECTED</span>
            <h2>Everything<br />in your orbit.</h2>
            <p>Your notes, plans and ideas come together in one living space.</p>
          </div>
          <div className="orbit-cinema-visual" aria-hidden="true">
            <div className="orbit-cinema-halo orbit-halo-one" />
            <div className="orbit-cinema-halo orbit-halo-two" />
            <div className="orbit-cinema-sphere">
              <div className="orbit-sphere-shine" />
              <div className="orbit-sphere-core">ORBIT</div>
              <span className="orbit-sphere-line line-one" />
              <span className="orbit-sphere-line line-two" />
              <span className="orbit-sphere-line line-three" />
            </div>
            <div className="orbit-cinema-track track-memory"><div className="orbit-cinema-chip chip-notes"><b>01</b><span>MEMORIES</span></div></div>
            <div className="orbit-cinema-track track-ideas"><div className="orbit-cinema-chip chip-ideas"><b>02</b><span>IDEAS</span></div></div>
            <div className="orbit-cinema-track track-tasks"><div className="orbit-cinema-chip chip-tasks"><b>03</b><span>TASKS</span></div></div>
            <div className="orbit-cinema-track track-answers"><div className="orbit-cinema-chip chip-search"><b>04</b><span>ANSWERS</span></div></div>
          </div>
          <div className="orbit-cinema-copy orbit-cinema-copy-right">
            <span className="orbit-kicker">ONE PLACE. EVERY THOUGHT.</span>
            <h2>Find the<br />connection.</h2>
            <p>Zoom into a memory, follow an idea, and bring the details back into focus.</p>
          </div>
          <div className="orbit-cinema-caption">SCROLL TO EXPLORE <span>↓</span></div>
        </div>
      </section>

      <section data-scroll-reveal className="mx-auto max-w-5xl px-5 py-16">
        <div className="glass overflow-hidden rounded-3xl">
          <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-3">
            <span className="h-2.5 w-2.5 rounded-full bg-white/20" /><span className="h-2.5 w-2.5 rounded-full bg-white/20" /><span className="h-2.5 w-2.5 rounded-full bg-white/20" />
          </div>
          <div className="grid gap-6 p-6 md:grid-cols-2">
            <div className="space-y-3">
              <p className="rounded-xl bg-white/5 p-3 text-sm">What did I decide about the launch date?</p>
              <p className="rounded-xl bg-gradient-to-r from-violet/30 to-volt/30 p-3 text-sm">
                You noted on Tuesday that launch moves to March 4, after the security review. Want me to create a task for the review?
              </p>
            </div>
            <ul className="space-y-3 text-sm">
              <li className="rounded-xl border border-white/10 p-3"><b className="block font-medium">Launch plan</b><span className="text-mist">Work · launch, security</span></li>
              <li className="rounded-xl border border-white/10 p-3"><b className="block font-medium">Security review checklist</b><span className="text-mist">Work · security</span></li>
            </ul>
          </div>
        </div>
      </section>

      <section data-scroll-reveal className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="max-w-xl font-display text-3xl font-semibold">A memory that works as hard as you do</h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => (
            <article key={f.title} data-scroll-reveal className={`glass p-6 ${i % 3 === 1 ? "rounded-[1.75rem]" : "rounded-xl"}`}>
              <h3 className="font-display text-lg font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-mist">{f.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="font-display text-3xl font-semibold">How ORBIT works</h2>
        <ol className="mt-10 grid gap-8 md:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.title} data-scroll-reveal className="border-t border-violet/50 pt-4">
              <span className="text-sm text-volt">Step {i + 1}</span>
              <h3 className="mt-1 font-display text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm text-mist">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="mb-10 font-display text-3xl font-semibold">Simple pricing</h2>
        <Pricing />
      </section>

      <section data-scroll-reveal className="px-5 py-16">
        <h2 className="mb-10 text-center font-display text-3xl font-semibold">Questions, answered</h2>
        <Faq />
      </section>
    </Page>
  );
}
