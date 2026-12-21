"use client";
import { useStore } from "@/lib/store";
import { Icon } from "./Icon";

export function Toasts() {
  const { toasts } = useStore();
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex flex-col gap-2" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`page-in glass pointer-events-auto flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm ${t.kind === "error" ? "border-red-400/50 text-red-300" : "border-emerald-400/40 text-emerald-300"}`}>
          <Icon name={t.kind === "error" ? "close" : "check"} size={16} />{t.text}
        </div>
      ))}
    </div>
  );
}
