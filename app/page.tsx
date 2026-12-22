import Link from "next/link";
import { Page } from "@/components/Page";
import { OrbitHero } from "@/components/OrbitHero";

const modes = [
  ["01","Game Mode","للألعاب وتطويرها، الاستراتيجيات، الإعدادات، وحل مشاكل الأداء."],
  ["02","Work Mode","للمشروعات والمهام والمستندات وتنظيم سير العمل."],
  ["03","Free Mode","مساعدتك في استخدام الكمبيوتر والتطبيقات وتشخيص المشاكل."],
  ["04","Personal Mode","للتخطيط اليومي والتعلم والأهداف وتنظيم أمورك."],
  ["05","Business Mode","لأفكار الأعمال والتسويق والعملاء وإدارة المشروعات."],
];
const highlights = [
  ["محادثة طبيعية","تحدث مع ORBIT كتابةً أو بالصوت، واحتفظ بسياق محادثتك."],
  ["مساعد متعدد الاستخدامات","انتقل بين خمسة أوضاع مصممة لاحتياجات مختلفة."],
  ["تنظيم ومتابعة","حوّل الأفكار إلى مهام وخطط قابلة للمتابعة."],
  ["اتصال بين الأجهزة","توجه ORBIT ليتصل بنسخة الكمبيوتر من خلال ربط آمن وصلاحيات واضحة."],
];
export default function Home() {
 return <Page>
  <section className="mx-auto grid max-w-6xl items-center gap-8 px-5 pb-20 pt-16 md:grid-cols-2 md:pt-24">
   <div><p className="text-xs font-semibold tracking-[.3em] text-violet-300">YOUR PERSONAL AI ORBIT</p>
    <h1 className="mt-5 font-display text-5xl font-semibold leading-[1.08] tracking-tight sm:text-7xl">كل أدواتك.<br/><span className="text-violet-300">في مدار واحد.</span></h1>
    <p className="mt-6 max-w-xl text-lg leading-8 text-mist">ORBIT مساعدك الذكي الشخصي. مساحة واحدة للمحادثة والتخطيط والعمل والتعلم والألعاب وإدارة أفكارك.</p>
    <div className="mt-8 flex flex-wrap gap-3"><Link href="/download" className="btn-primary">اكتشف التحميل</Link><Link href="/pricing" className="btn-ghost">الخطط والأسعار</Link></div>
    <p className="mt-4 text-xs text-zinc-500">موقع ORBIT الرسمي · تعريف المنتج والتحميل والاشتراكات</p>
   </div><OrbitHero/>
  </section>
  <section className="mx-auto max-w-6xl px-5 py-20">
   <div className="max-w-2xl"><p className="text-xs tracking-[.25em] text-violet-300">ONE ASSISTANT. FIVE MODES.</p><h2 className="mt-3 font-display text-3xl font-semibold sm:text-4xl">وضع مناسب لكل جزء من يومك</h2><p className="mt-4 leading-7 text-mist">اختار الوضع المناسب، وORBIT يكيّف طريقة مساعدته مع طبيعة اللي بتعمله.</p></div>
   <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{modes.map(([n,title,body])=><article key={title} className="glass rounded-2xl p-6"><span className="text-xs tracking-widest text-violet-300">{n} / ORBIT MODE</span><h3 className="mt-5 font-display text-xl font-semibold">{title}</h3><p className="mt-3 text-sm leading-7 text-mist">{body}</p></article>)}</div>
  </section>
  <section className="mx-auto max-w-6xl px-5 py-20"><div className="grid gap-10 md:grid-cols-[.8fr_1.2fr]"><div><p className="text-xs tracking-[.25em] text-violet-300">BUILT AROUND YOU</p><h2 className="mt-3 font-display text-3xl font-semibold">أكثر من مجرد شات</h2><p className="mt-4 leading-7 text-mist">ORBIT بيتصمم كمساعد شخصي يساعدك تفكر وتنظم وتنفذ، مع توضيح قدراته الفعلية وحدود الاتصال بالخدمات والأجهزة.</p></div><div className="grid gap-4 sm:grid-cols-2">{highlights.map(([title,body])=><div key={title} className="border-t border-violet-400/40 pt-4"><h3 className="font-semibold">{title}</h3><p className="mt-2 text-sm leading-7 text-mist">{body}</p></div>)}</div></div></section>
  <section className="mx-auto max-w-6xl px-5 py-20"><div className="glass flex flex-col items-start justify-between gap-6 rounded-3xl p-8 md:flex-row md:items-center md:p-12"><div><p className="text-xs tracking-[.25em] text-violet-300">GET ORBIT</p><h2 className="mt-3 font-display text-3xl font-semibold">ابدأ رحلتك مع ORBIT</h2><p className="mt-3 max-w-xl text-sm leading-7 text-mist">راجع إصدارات البرنامج ومتطلبات التشغيل وحالة توفر نسخة الكمبيوتر من صفحة التحميل الرسمية.</p></div><Link href="/download" className="btn-primary shrink-0">صفحة التحميل</Link></div></section>
  <section className="mx-auto max-w-6xl px-5 py-16"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs tracking-[.25em] text-violet-300">MEMBERSHIP</p><h2 className="mt-3 font-display text-3xl font-semibold">خطط ORBIT</h2><p className="mt-3 text-sm text-mist">اشتراكات شهرية بالدولار الأمريكي.</p></div><Link href="/pricing" className="text-sm text-violet-300 hover:text-white">عرض كل الخطط ←</Link></div><div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">{[["Free","$0"],["Pro","$20"],["Plus","$50"],["Max","$100"],["Full","$300"]].map(([name,price])=><div key={name} className="rounded-2xl border border-white/10 p-5"><h3 className="font-display text-lg font-semibold">{name}</h3><p className="mt-3 text-2xl font-semibold">{price}<span className="text-xs font-normal text-mist"> / شهر</span></p></div>)}</div></section>
 </Page>;
}
