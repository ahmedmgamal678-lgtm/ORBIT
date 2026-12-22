import Link from "next/link";
import { Page } from "@/components/Page";

export const metadata = {
  title: "ORBIT Updates",
  description: "Latest ORBIT Desktop releases, improvements, and fixes.",
};

const releases = [
  {
    version: "0.2.0",
    date: "22 ديسمبر 2026",
    status: "أحدث إصدار",
    changes: [
      "إصلاح مسار فتح مساحة ORBIT Desktop المحلية.",
      "تحسين إمكانية تشغيل مساحة العمل عند بدء البرنامج.",
      "تحديث حزمة تثبيت Windows.",
    ],
  },
];

export default function UpdatesPage() {
  return (
    <Page>
      <section className="mx-auto max-w-5xl px-5 py-20">
        <p className="text-xs tracking-[.25em] text-violet-300">ORBIT CHANGELOG</p>
        <h1 className="mt-3 font-display text-4xl font-semibold sm:text-5xl">التحديثات</h1>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-mist">
          تابع الإصدارات الجديدة والإصلاحات والتحسينات التي تصل إلى ORBIT.
        </p>

        <div className="mt-10 glass rounded-3xl p-7 md:p-9">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs tracking-widest text-violet-300">LATEST RELEASE</p>
              <h2 className="mt-2 font-display text-2xl font-semibold">ORBIT Desktop v0.2.0</h2>
              <p className="mt-2 text-sm text-mist">22 ديسمبر 2026 · Windows 10/11 · 64-bit</p>
            </div>
            <span className="rounded-full border border-violet-400/40 px-3 py-1 text-xs text-violet-200">أحدث إصدار</span>
          </div>
          <ul className="mt-7 space-y-3 text-sm leading-7 text-mist">
            {releases[0].changes.map((change) => (
              <li key={change} className="flex gap-3">
                <span className="text-violet-300">✓</span><span>{change}</span>
              </li>
            ))}
          </ul>
          <Link href="/download" className="btn-primary mt-8 inline-flex">تحميل آخر إصدار</Link>
        </div>

        <div className="mt-8 rounded-2xl border border-white/10 p-6">
          <h2 className="font-display text-xl font-semibold">طريقة تثبيت التحديثات القادمة</h2>
          <p className="mt-3 text-sm leading-7 text-mist">
            في الإصدارات القادمة، نزّل ملف التحديث وشغّله فوق النسخة المثبتة؛ لا تحتاج إلى إزالة ORBIT كل مرة.
            أغلق البرنامج قبل تشغيل المثبّت. سننشر هنا تفاصيل كل إصدار ورابطه.
          </p>
          <p className="mt-3 text-xs leading-6 text-zinc-500">
            التحديثات تُثبّت يدويًا من ملف التثبيت حاليًا؛ التحديث التلقائي من داخل التطبيق غير متاح بعد.
          </p>
        </div>

        <a
          href="https://github.com/ahmedmgamal678-lgtm/ORBIT/releases"
          target="_blank"
          rel="noreferrer"
          className="mt-8 inline-flex text-sm text-violet-300 hover:text-white"
        >
          سجل الإصدارات الكامل على GitHub
        </a>
      </section>
    </Page>
  );
}
