import { Page } from "@/components/Page";

export const metadata = { title: "About — ORBIT" };

export default function About() {
  return (
    <Page>
      <section className="prose-page mx-auto max-w-3xl px-5 py-20">
        <h1 className="mb-6 font-display text-4xl font-semibold">About ORBIT</h1>
        <p>People lose useful information every day: a decision from last week, an idea from the shower, a link someone sent. ORBIT exists so that nothing you learn has to be learned twice.</p>
        <h2>What we believe</h2>
        <p>Your knowledge is yours. An assistant should work from what you have actually saved, say when it does not know, and never get in the way.</p>
        <h2>How we build</h2>
        <p>ORBIT is built to run on free and low-cost services, so anyone can host it and use their own AI key.</p>
      </section>
    </Page>
  );
}
