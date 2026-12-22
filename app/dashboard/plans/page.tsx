"use client";

const plans = [
  { name: "Free", price: 0, description: "للبداية وتجربة ORBIT", features: ["الوصول إلى أوضاع ORBIT الخمسة", "محادثات ومهام أساسية", "تنظيم الذكريات"] },
  { name: "Pro", price: 20, description: "للاستخدام الشخصي المنتظم", features: ["كل مزايا Free", "حدود استخدام أعلى", "أولوية في الميزات الجديدة"] },
  { name: "Plus", price: 50, description: "للاستخدام المكثف", features: ["كل مزايا Pro", "سعة أكبر للمحادثات والمهام", "أدوات إنتاجية إضافية عند تفعيلها"] },
  { name: "Max", price: 100, description: "للمشروعات وسير العمل المتقدم", features: ["كل مزايا Plus", "حدود أعلى للأعمال متعددة الخطوات", "إدارة أوسع للمشروعات"] },
  { name: "Full", price: 300, description: "الخطة الأعلى", features: ["كل مزايا Max", "أعلى حدود استخدام ضمن الخدمة", "الوصول إلى الميزات المتقدمة المتاحة"] },
];

export default function PlansPage() {
  return <div className="space-y-6">
    <header><p className="text-xs uppercase tracking-[.25em] text-violet-300">ORBIT MEMBERSHIP</p><h1 className="mt-2 font-display text-2xl font-semibold">الاشتراكات والخطط</h1><p className="mt-2 text-sm text-mist">الأسعار الشهرية بالدولار الأمريكي حسب التسعير المحدد للمشروع.</p></header>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {plans.map((plan) => <article key={plan.name} className="rounded-2xl border border-white/10 bg-white/[.025] p-5">
        <div className="flex items-start justify-between gap-3"><div><h2 className="font-display text-xl font-semibold">{plan.name}</h2><p className="mt-1 text-xs text-mist">{plan.description}</p></div>{plan.name === "Full" ? <span className="rounded-full border border-violet-400/30 px-2 py-1 text-[10px] text-violet-200">أعلى خطة</span> : null}</div>
        <p className="mt-5 font-display text-3xl font-semibold">{plan.price === 0 ? "$0" : "$" + plan.price}<span className="ml-1 text-xs font-normal text-mist">/ شهر</span></p>
        <ul className="mt-5 space-y-3 text-sm text-zinc-300">{plan.features.map((feature) => <li key={feature} className="flex gap-2"><span className="text-violet-300">✓</span><span>{feature}</span></li>)}</ul>
        <p className="mt-6 rounded-lg border border-white/10 px-3 py-2 text-center text-xs text-mist">{plan.price === 0 ? "الخطة المجانية" : "التفعيل والدفع غير متاحين بعد"}</p>
      </article>)}
    </div>
    <section className="rounded-2xl border border-amber-300/20 bg-amber-300/5 p-4 text-sm leading-7 text-mist"><strong className="text-white">ملاحظة مهمة:</strong> دي صفحة عرض الخطط والأسعار فقط. مفيش بوابة دفع أو اشتراكات فعلية متصلة حاليًا، ومش هيتم خصم أي مبلغ من الصفحة دي. تفعيل الدفع يحتاج مزود دفع موثوق وإعدادات آمنة وموافقة صاحب الحساب.</section>
  </div>;
}
