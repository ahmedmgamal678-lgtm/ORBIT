import { Page } from "@/components/Page";
import { features } from "@/lib/content";

export const metadata = { title: "Features — ORBIT" };

export default function Features() {
  return (
    <Page>
      <section className="mx-auto max-w-5xl px-5 py-20">
        <h1 className="font-display text-4xl font-semibold">Features</h1>
        <p className="mt-4 max-w-xl text-mist">Everything ORBIT does to help you remember, find and use what you know.</p>
        <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:grid-cols-2">
          {features.map((f) => (
            <article key={f.title} className="bg-black p-7">
              <h2 className="font-display text-xl font-semibold">{f.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-mist">{f.body}</p>
            </article>
          ))}
        </div>
      </section>
    </Page>
  );
}
