import { Page } from "@/components/Page";

export const metadata = { title: "Terms of Service — ORBIT" };

export default function Terms() {
  return (
    <Page>
      <section className="prose-page mx-auto max-w-3xl px-5 py-20">
        <h1 className="mb-6 font-display text-4xl font-semibold">Terms of Service</h1>
        <p>Template text. Have it reviewed by a lawyer and adapt it to your jurisdiction before launch.</p>
        <h2>Your account</h2>
        <p>You are responsible for keeping your credentials safe and for the content you store.</p>
        <h2>Acceptable use</h2>
        <p>Do not use ORBIT to break the law, harm others, or attack the service.</p>
        <h2>AI output</h2>
        <p>Assistant answers can be wrong. Check anything important against your original memories.</p>
      </section>
    </Page>
  );
}
