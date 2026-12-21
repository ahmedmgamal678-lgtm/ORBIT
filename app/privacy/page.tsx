import { Page } from "@/components/Page";

export const metadata = { title: "Privacy Policy — ORBIT" };

export default function Privacy() {
  return (
    <Page>
      <section className="prose-page mx-auto max-w-3xl px-5 py-20">
        <h1 className="mb-6 font-display text-4xl font-semibold">Privacy Policy</h1>
        <p>Template text. Have it reviewed by a lawyer and adapt it to your jurisdiction before launch.</p>
        <h2>What we collect</h2>
        <p>Your email, your hashed password, and the memories, tags and messages you create.</p>
        <h2>How we use it</h2>
        <p>To run your account and provide search and the assistant. When you ask the assistant a question, relevant memories are sent to the AI provider whose key you configured.</p>
        <h2>Your control</h2>
        <p>You can export or delete your data at any time.</p>
      </section>
    </Page>
  );
}
