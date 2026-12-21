"use client";
import { useStore } from "@/lib/store";

export default function Settings() {
  const { memories, tasks, notify } = useStore();
  function exportData() {
    const blob = new Blob([JSON.stringify({ memories, tasks }, null, 2)], { type: "application/json" });
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "orbit-export.json" });
    a.click();
    URL.revokeObjectURL(a.href);
    notify("success", "Export downloaded");
  }
  const rows = [
    ["Storage", "This browser only (local storage)"],
    ["Database", "Not connected"],
    ["Authentication", "Not connected. The login pages do not verify accounts yet."],
    ["AI provider", "Not connected. The assistant searches your memories only."],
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
