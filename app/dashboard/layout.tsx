"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { StoreProvider } from "@/lib/store";
import { AuthGate } from "@/components/AuthGate";
import { Sidebar } from "@/components/dash/Sidebar";
import { Toasts } from "@/components/dash/Toasts";
import { Icon } from "@/components/dash/Icon";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAssistant = pathname.startsWith("/dashboard/assistant");
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <AuthGate>
    <StoreProvider>
      <div className={isAssistant ? "h-screen overflow-hidden" : "min-h-screen lg:grid lg:grid-cols-[250px_1fr]"}>
        {!isAssistant && <aside className="sticky top-0 hidden h-screen border-r border-white/10 bg-black/40 lg:block"><Sidebar /></aside>}

        {!isAssistant && <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-black/70 px-4 py-3 backdrop-blur-xl lg:hidden">
          <span className="font-display font-semibold">ORBIT</span>
          <button onClick={() => setOpen(true)} aria-label="Open navigation" aria-expanded={open} className="rounded-lg p-2 text-mist hover:bg-white/10 hover:text-white"><Icon name="menu" /></button>
        </header>}
        {!isAssistant && open && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
            <div className="absolute inset-0 bg-black/70" onClick={() => setOpen(false)} />
            <div className="page-in absolute inset-y-0 left-0 w-72 border-r border-white/10 bg-night">
              <button onClick={() => setOpen(false)} aria-label="Close navigation" autoFocus className="absolute right-3 top-3 rounded-lg p-2 text-mist hover:text-white"><Icon name="close" /></button>
              <Sidebar onNavigate={() => setOpen(false)} />
            </div>
          </div>
        )}

        <main className={isAssistant ? "h-screen min-w-0 overflow-hidden p-0" : "min-w-0 px-4 py-6 sm:px-8 sm:py-8"}>
          <div key={pathname} className={isAssistant ? "h-full w-full" : "page-in mx-auto max-w-5xl"}>{children}</div>
        </main>
      </div>
      <Toasts />
    </StoreProvider>
    </AuthGate>
  );
}
