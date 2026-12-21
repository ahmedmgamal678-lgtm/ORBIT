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

      <section className="orbit-film" aria-label="ORBIT cinematic experience">
        <div className="orbit-film-sticky">
          <div className="film-world" aria-hidden="true">
            <div className="film-stars" />
            <div className="film-grid-floor" />
            <div className="film-light-beam beam-a" />
            <div className="film-light-beam beam-b" />
            <div className="film-portal portal-back" />
            <div className="film-portal portal-front" />
            <div className="film-core">
              <div className="film-core-glass"><span>ORBIT</span><small>YOUR WORLD, CONNECTED</small></div>
              <i className="core-glint" />
            </div>
            <div className="film-object object-memory"><small>MEMORY / 001</small><b>The things<br/>worth keeping.</b><span>NOTES · MOMENTS · DETAILS</span></div>
            <div className="film-object object-idea"><small>IDEA / 024</small><b>One thought<br/>becomes many.</b><span>CAPTURE → CONNECT</span></div>
            <div className="film-object object-task"><small>FOCUS / 008</small><b>Make the next<br/>move matter.</b><span>PLAN · BUILD · FINISH</span></div>
            <div className="film-data data-a">REMEMBER EVERYTHING <i>✳</i></div>
            <div className="film-data data-b">FIND THE SIGNAL <i>✳</i></div>
            <div className="film-data data-c">ALL YOUR THOUGHTS / ONE ORBIT</div>
            <div className="film-particle particle-a" /><div className="film-particle particle-b" /><div className="film-particle particle-c" /><div className="film-particle particle-d" />
          </div>
          <div className="film-title film-title-one"><span>01 / THE UNIVERSE OF YOU</span><h2>Your mind<br/>has no limits.</h2><p>Every note. Every idea. Every plan.<br/>A whole world, waiting to connect.</p></div>
          <div className="film-title film-title-two"><span>02 / EVERYTHING CONNECTS</span><h2>Watch it all<br/>come together.</h2><p>Memories move closer. Ideas find each other.<br/>The bigger picture comes into focus.</p></div>
          <div className="film-title film-title-three"><span>03 / YOUR NEXT CHAPTER</span><h2>Make space<br/>for what’s next.</h2><p>Search less. Discover more.<br/>Move forward with ORBIT.</p></div>
          <div className="film-scroll-note">SCROLL TO MOVE THROUGH THE STORY <b>↓</b></div>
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
