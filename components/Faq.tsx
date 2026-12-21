import { faqs } from "@/lib/content";

export function Faq() {
  return (
    <div className="mx-auto max-w-3xl divide-y divide-white/10 rounded-2xl border border-white/10">
      {faqs.map((f) => (
        <details key={f.q} className="group px-6 py-4">
          <summary className="flex cursor-pointer list-none items-center justify-between font-medium">
            {f.q}<span className="text-mist transition-transform group-open:rotate-45">+</span>
          </summary>
          <p className="mt-3 max-w-prose text-sm leading-relaxed text-mist">{f.a}</p>
        </details>
      ))}
    </div>
  );
}
