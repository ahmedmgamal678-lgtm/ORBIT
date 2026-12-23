"use client";

import { useCallback, useEffect, useState } from "react";

type ActionPlan = {
  id: string;
  toolId: string;
  mode: string;
  status: "blocked" | "proposed" | "awaiting_confirmation" | "cancelled";
  steps: string[];
  requiresConfirmation: boolean;
  executable: false;
  message: string;
  createdAt: string;
  updatedAt: string;
};

const STATUS: Record<ActionPlan["status"], { label: string; style: string }> = {
  blocked: { label: "Blocked", style: "border-red-400/20 bg-red-400/10 text-red-300" },
  proposed: { label: "Proposed", style: "border-violet-400/20 bg-violet-400/10 text-violet-200" },
  awaiting_confirmation: { label: "Awaiting confirmation", style: "border-amber-400/20 bg-amber-400/10 text-amber-200" },
  cancelled: { label: "Cancelled", style: "border-white/10 bg-white/5 text-zinc-400" },
};
const MODES: Record<string, string> = {
  game: "Game", work: "Work", free: "Free", personal: "Personal", business: "Business",
};

function readableDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown date" : date.toLocaleString();
}

export default function ActionsPage() {
  const [plans, setPlans] = useState<ActionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [cancelling, setCancelling] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/actions", { cache: "no-store" });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        if (response.status === 500) {
          throw new Error("سجل الإجراءات يحتاج إلى تجهيز جدول قاعدة البيانات أولًا. لم يتم تغيير أي بيانات.");
        }
        throw new Error(data?.error || "تعذر تحميل سجل الإجراءات.");
      }
      setPlans(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "حدث خطأ غير متوقع.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function cancelPlan(plan: ActionPlan) {
    if (!window.confirm("هل تريد إلغاء هذه الخطة؟ لن يتم تنفيذ أي إجراء.")) return;
    setCancelling(plan.id);
    setNotice("");
    try {
      const response = await fetch(`/api/actions/${encodeURIComponent(plan.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel" }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error || "تعذر إلغاء الخطة.");
      setPlans(current => current.map(item => item.id === plan.id ? data.plan : item));
      setNotice("تم إلغاء الخطة.");
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "تعذر إلغاء الخطة.");
    } finally {
      setCancelling("");
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-violet-300">ORBIT ENGINE</p>
          <h1 className="mt-2 font-display text-2xl font-semibold">Action History</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-mist">مراجعة الخطط التي جهزها ORBIT، خطواتها وحالتها. السجل يعرض الخطط فقط ولا ينفّذ أي إجراء على جهازك.</p>
        </div>
        <button type="button" onClick={() => void load()} disabled={loading} className="rounded-xl border border-white/10 px-4 py-2 text-sm text-zinc-200 hover:bg-white/5 disabled:opacity-50">
          {loading ? "جاري التحديث..." : "تحديث السجل"}
        </button>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <div className="glass rounded-2xl p-4"><p className="text-xs text-mist">Total plans</p><p className="mt-2 font-display text-2xl">{plans.length}</p></div>
        <div className="glass rounded-2xl p-4"><p className="text-xs text-mist">Pending review</p><p className="mt-2 font-display text-2xl">{plans.filter(p => p.status === "proposed" || p.status === "awaiting_confirmation").length}</p></div>
        <div className="glass rounded-2xl p-4"><p className="text-xs text-mist">Execution</p><p className="mt-2 text-sm font-medium text-amber-200">Disabled</p></div>
      </div>

      {notice ? <p role="status" className="mt-4 rounded-xl border border-white/10 px-4 py-3 text-sm text-zinc-300">{notice}</p> : null}
      {error ? <div role="alert" className="mt-5 rounded-2xl border border-amber-400/20 bg-amber-400/5 p-5"><p className="font-medium text-amber-200">السجل غير جاهز بعد</p><p className="mt-2 text-sm leading-6 text-zinc-300">{error}</p><p className="mt-2 text-xs text-zinc-500">ملف الترحيل موجود في المستودع: database/migrations/20261223_orbit_action_plans.sql</p></div> : null}

      {loading ? <div className="skeleton mt-5 h-32" aria-busy="true" /> : !error && plans.length === 0 ? (
        <div className="mt-6 rounded-3xl border border-dashed border-white/15 p-10 text-center">
          <p className="font-medium">لا توجد خطط محفوظة حتى الآن</p>
          <p className="mt-2 text-sm text-mist">عندما يجهز ORBIT خطة إجراء ويتم حفظها، ستظهر هنا.</p>
        </div>
      ) : !error ? (
        <div className="mt-6 space-y-3">
          {plans.map(plan => (
            <article key={plan.id} className="glass rounded-2xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-medium">{plan.toolId.replaceAll("_", " ")}</p>
                  <p className="mt-1 text-xs text-mist">{MODES[plan.mode] || plan.mode} Mode · {readableDate(plan.createdAt)}</p>
                </div>
                <span className={`rounded-full border px-3 py-1 text-xs ${STATUS[plan.status]?.style || STATUS.blocked.style}`}>{STATUS[plan.status]?.label || plan.status}</span>
              </div>
              {plan.steps?.length ? <ol className="mt-4 space-y-2">{plan.steps.map((step, index) => <li key={index} className="flex gap-3 text-sm text-zinc-300"><span className="text-violet-300">{index + 1}.</span><span>{step}</span></li>)}</ol> : null}
              <p className="mt-4 text-xs leading-5 text-zinc-500">{plan.message}</p>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/5 pt-3">
                <span className="text-xs text-zinc-500">Execution: <strong className="text-amber-200">Disabled</strong>{plan.requiresConfirmation ? " · Confirmation required" : ""}</span>
                {plan.status !== "cancelled" ? <button type="button" onClick={() => void cancelPlan(plan)} disabled={cancelling === plan.id} className="rounded-lg border border-red-400/20 px-3 py-1.5 text-xs text-red-300 hover:bg-red-400/10 disabled:opacity-50">{cancelling === plan.id ? "جاري الإلغاء..." : "إلغاء الخطة"}</button> : null}
              </div>
            </article>
          ))}
        </div>
      ) : null}
    </div>
  );
}
