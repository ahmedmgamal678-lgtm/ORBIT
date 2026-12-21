import { Page } from "@/components/Page";
import { Pricing } from "@/components/Pricing";

export const metadata = { title: "Pricing — ORBIT" };

export default function PricingPage() {
  return (
    <Page>
      <section className="mx-auto max-w-6xl px-5 py-20">
        <h1 className="font-display text-4xl font-semibold">Pricing</h1>
        <p className="mb-12 mt-4 max-w-xl text-mist">Start free. Upgrade when you need more room.</p>
        <Pricing />
      </section>
    </Page>
  );
}
