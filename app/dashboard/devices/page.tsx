"use client";
import { useCallback, useEffect, useState } from "react";

type ServerStatus = { database: boolean; authentication: boolean; aiProvider: boolean; storage: string };
type BrowserStatus = { online: boolean; browser: string; platform: string; language: string; cores: number | null; memory: number | null; screen: string; battery: string };

function readBrowserStatus(): BrowserStatus {
  const nav = navigator as Navigator & { deviceMemory?: number; userAgentData?: { platform?: string } };
  const ua = nav.userAgent;
  const browser = /Edg\//.test(ua) ? "Microsoft Edge" : /Chrome\//.test(ua) ? "Google Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "متصفح آخر";
  return { online: navigator.onLine, browser, platform: nav.userAgentData?.platform || navigator.platform || "غير معروف", language: navigator.language, cores: navigator.hardwareConcurrency || null, memory: nav.deviceMemory || null, screen: `${screen.width} × ${screen.height}`, battery: "غير متاح في المتصفح" };
}

function Status({ ok, yes, no }: { ok: boolean; yes: string; no: string }) {
  return <span className={ok ? "text-emerald-300" : "text-amber-300"}>{ok ? "● " + yes : "○ " + no}</span>;
}

export default function DevicesPage() {
  const [browser, setBrowser] = useState<BrowserStatus | null>(null);
  const [server, setServer] = useState<ServerStatus | null>(null);
  const [checking, setChecking] = useState(false);
  const refresh = useCallback(async () => {
    setChecking(true);
    if (typeof navigator !== "undefined") setBrowser(readBrowserStatus());
    try {
      const response = await fetch("/api/system/status", { cache: "no-store" });
      if (!response.ok) throw new Error("status");
      setServer(await response.json());
    } catch { setServer(null); }
    setChecking(false);
  }, []);
  useEffect(() => {
    void refresh();
    const onOnline = () => setBrowser(readBrowserStatus());
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOnline);
    return () => { window.removeEventListener("online", onOnline); window.removeEventListener("offline", onOnline); };
  }, [refresh]);

  const items = [
    ["الذاكرة السحابية", server ? <Status ok={server.database} yes="متصلة" no="غير متصلة" /> : "جارٍ الفحص"],
    ["تسجيل الدخول", server ? <Status ok={server.authentication} yes="متصل" no="غير متصل" /> : "جارٍ الفحص"],
    ["محرك الذكاء الاصطناعي", server ? <Status ok={server.aiProvider} yes="مهيأ على الخادم" no="لم يتم إعداد مزود AI" /> : "جارٍ الفحص"],
    ["برنامج الكمبيوتر المرافق", <span className="text-amber-300">غير مثبت — التحكم الكامل عن بُعد غير مفعّل</span>],
  ];

  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><p className="text-xs uppercase tracking-[.25em] text-violet-300">ORBIT CONNECT</p><h1 className="mt-2 font-display text-2xl font-semibold">الأجهزة والاتصال</h1><p className="mt-2 text-sm text-mist">حالة الاتصال ومعلومات الجهاز الذي فتح ORBIT حاليًا.</p></div>
      <button className="btn-ghost" onClick={() => void refresh()} disabled={checking}>{checking ? "جارٍ الفحص…" : "إعادة الفحص"}</button>
    </div>
    <section className="glass rounded-2xl p-5">
      <h2 className="mb-4 font-display text-lg font-semibold">حالة خدمات ORBIT</h2>
      <div className="grid gap-3 sm:grid-cols-2">{items.map(([label,value])=><div key={String(label)} className="rounded-xl border border-white/10 p-4"><p className="mb-2 text-xs text-mist">{label}</p><p className="text-sm">{value}</p></div>)}</div>
    </section>
    <section className="glass rounded-2xl p-5">
      <h2 className="mb-4 font-display text-lg font-semibold">معلومات الجهاز الحالي</h2>
      {browser ? <dl className="grid gap-4 sm:grid-cols-2">{[
        ["الاتصال بالإنترنت",browser.online?"متصل":"غير متصل"],["المتصفح",browser.browser],["النظام / المنصة",browser.platform],["اللغة",browser.language],["أنوية المعالج التي يعلنها المتصفح",browser.cores ?? "غير متاح"],["ذاكرة الجهاز التقريبية (GB)",browser.memory ?? "غير متاح"],["دقة الشاشة",browser.screen]
      ].map(([k,v])=><div key={String(k)}><dt className="text-xs text-mist">{k}</dt><dd className="mt-1 text-sm">{v}</dd></div>)}</dl> : <p className="text-sm text-mist">جارٍ قراءة معلومات المتصفح…</p>}
      <p className="mt-4 text-xs leading-6 text-mist">المعلومات دي يتيحها المتصفح فقط، ومش قياس كامل لحرارة الجهاز أو استهلاك المعالج والرام. بعض البيانات قد تكون تقريبية أو غير متاحة حسب المتصفح.</p>
    </section>
    <section className="rounded-2xl border border-amber-300/20 bg-amber-300/5 p-5">
      <h2 className="font-display text-lg font-semibold">التحكم الكامل في الكمبيوتر</h2>
      <p className="mt-2 text-sm leading-7 text-mist">التحكم في الملفات والبرامج أو تنفيذ أوامر على الكمبيوتر وهو بعيد عنك يحتاج برنامج ORBIT Companion يعمل على الكمبيوتر، مع ربط آمن وموافقة واضحة على كل صلاحية. البرنامج ده مش موجود أو متصل حاليًا، لذلك ORBIT لا يدّعي إنه يقدر يتحكم في الكمبيوتر أو يطفّيه من الصفحة دي.</p>
    </section>
  </div>;
}
