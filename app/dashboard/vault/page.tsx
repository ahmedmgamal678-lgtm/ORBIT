import { Icon } from "@/components/dash/Icon";

export default function Vault() {
  return (
    <div>
      <h1 className="font-display text-2xl font-semibold">Vault</h1>
      <div className="mt-6 rounded-3xl border border-dashed border-white/15 p-10 text-center">
        <span className="mx-auto mb-3 inline-flex text-violet"><Icon name="vault" size={28} /></span>
        <p className="font-display text-lg font-semibold">The Vault is not available yet</p>
        <p className="mx-auto mt-2 max-w-md text-sm text-mist">Private, encrypted storage needs real accounts and a database, which arrive in the next build step. Nothing is stored here today.</p>
      </div>
    </div>
  );
}
