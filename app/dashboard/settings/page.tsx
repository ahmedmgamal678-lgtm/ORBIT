"use client";
import { useEffect, useState } from "react";
import { useStore } from "@/lib/store";

type ConnectionStatus = {
  storage: "database" | "unavailable";
  database: boolean;
  authentication: boolean;
  aiProvider: boolean;
};

export default function Settings() {
  const { memories, tasks, notify } = useStore();
  const [status, setStatus] = useState<ConnectionStatus | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/system/status", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not check connection status");
        return response.json();
      })
      .then((data: ConnectionStatus) => { if (active) setStatus(data); })
      .catch(() => {
        if (active) setStatus({ storage: "unavailable", database: false, authentication: false, aiProvider: false });
      });
    return () => { active = false; };
  }, []);

  function exportData() {
    const blob = new Blob([JSON.stringify({ memories, tasks }, null, 2)], { type: "application/json" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "orbit-export.json" });
    a.click();
    URL.revokeObjectURL(a.href);
    notify("success", "Export downloaded");
  }

  const rows = [
    ["Storage", status ? (status.database ? "Neon database (cloud storage)" : "Connection unavailable") : "Checking…"],
    ["Database", status ? (status.database ? "Connected" : "Not connected") : "Checking…"],
    ["Authentication", status ? (status.authentication ? "Neon Auth connected" : "Not connected") : "Checking…"],
    ["AI provider", status ? (status.aiProvider ? "Provider configured" : "Not connected. The assistant searches your memories only.") : "Checking…"],
  ];

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold">Settings</h1>
      <h2 className="mb-3 mt-6 font-display text-lg font-semibold">Connection status</h2>
      <dl className="glass divide-y divide-white/10 rounded-2xl">
        {rows.map(([k, v]) => (<div key={k} className="flex flex-col gap-1 px-5 py-3.5 sm:flex-row sm:justify-between"><dt className="text-sm text-mist">{k}</dt><dd className="text-sm">{v}</dd></div>))}
      </dl>
      <h2 className="mb-3 mt-8 font-display text-lg font-semibold">Your data</h2>
      <button onClick={exportData} className="btn-ghost">Export memories and tasks (JSON)</button>
    </div>
  );
}
