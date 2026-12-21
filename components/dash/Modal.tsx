"use client";
import { useEffect, useRef } from "react";

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }} aria-labelledby="modal-title"
      className="m-auto w-[min(92vw,34rem)] rounded-3xl border border-white/15 bg-night p-0 text-zinc-100 shadow-[0_0_80px_-20px_rgba(139,92,246,0.5)] backdrop:bg-black/70 backdrop:backdrop-blur-sm">
      {open && (
        <div className="p-6">
          <h2 id="modal-title" className="font-display text-xl font-semibold">{title}</h2>
          <div className="mt-4">{children}</div>
        </div>
      )}
    </dialog>
  );
}
