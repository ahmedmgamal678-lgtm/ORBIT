import { Page } from "@/components/Page";

export const metadata = {
  title: "ORBIT Updates",
  description: "Download the latest ORBIT Desktop update for Windows.",
};

const version = "0.2.1";
const updateUrl =
  "https://github.com/ahmedmgamal678-lgtm/ORBIT/releases/download/desktop-latest/ORBIT-Update-0.2.1.exe";

export default function UpdatesPage() {
  return (
    <Page>
      <section className="mx-auto max-w-5xl px-5 py-20">
        <p className="text-xs tracking-[.25em] text-violet-300">ORBIT UPDATES</p>
        <h1 className="mt-3 font-display text-4xl font-semibold sm:text-5xl">تحديث ORBIT</h1>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-mist">
          اضغط على الزر لتنزيل آخر تحديث متاح لبرنامج ORBIT على Windows.
        </p>

        <div className="glass mt-10 rounded-3xl p-7 md:p-9">
          <p className="text-xs tracking-widest text-violet-300">LATEST UPDATE</p>
          <h2 className="mt-2 font-display text-2xl font-semibold">ORBIT Desktop v{version}</h2>
          <p className="mt-2 text-sm text-mist">Windows 10/11 · 64-bit</p>
          <a href={updateUrl} className="btn-primary mt-8 inline-flex items-center justify-center" aria-label={`Download the last ORBIT update version ${version} for Windows`}>
            Download the Last Update · v{version}
          </a>
          <p className="mt-4 text-xs leading-6 text-zinc-500">
            أغلق ORBIT، ثم افتح ملف التحديث الخاص بالإصدار {version} واتبع خطوات التثبيت. لا تحتاج إلى حذف النسخة الحالية.
          </p>
        </div>
      </section>
    </Page>
  );
}
