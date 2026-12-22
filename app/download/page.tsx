import Link from "next/link";
import { Page } from "@/components/Page";

export const metadata = {
  title: "Download ORBIT",
  description: "Download ORBIT Desktop and its latest Windows updates.",
};

const version = "0.2.1";
const installerUrl =
  "https://github.com/ahmedmgamal678-lgtm/ORBIT/releases/download/desktop-latest/ORBIT-Setup-0.2.1.exe";
const updateUrl =
  "https://github.com/ahmedmgamal678-lgtm/ORBIT/releases/download/desktop-latest/ORBIT-Update-0.2.1.exe";

export default function DownloadPage() {
  return (
    <Page>
      <section className="mx-auto max-w-5xl px-5 py-20">
        <p className="text-xs tracking-[.25em] text-violet-300">OFFICIAL DOWNLOADS</p>
        <h1 className="mt-3 font-display text-4xl font-semibold sm:text-5xl">Download ORBIT</h1>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-mist">
          Get ORBIT Desktop for Windows and download future updates from one place.
        </p>

        <div className="mt-12 grid gap-5 md:grid-cols-2">
          <article className="glass rounded-3xl p-7">
            <div className="text-3xl">▣</div>
            <h2 className="mt-5 font-display text-2xl font-semibold">ORBIT Desktop</h2>
            <p className="mt-3 text-sm leading-7 text-mist">
              Version {version} · Windows 10/11 · 64-bit
            </p>
            <p className="mt-1 text-xs text-zinc-500">Installer size: approximately 202 MB</p>
            <a href={installerUrl} className="btn-primary mt-7 inline-flex items-center justify-center" aria-label={`Download ORBIT Desktop version ${version} for Windows`}>
              Download for Desktop · v{version}
            </a>
            <p className="mt-4 text-xs leading-6 text-zinc-500">
              Download the installer and follow the setup steps.
            </p>
          </article>

          <article className="rounded-3xl border border-white/10 p-7">
            <div className="text-3xl">↻</div>
            <h2 className="mt-5 font-display text-2xl font-semibold">ORBIT Updates</h2>
            <p className="mt-3 text-sm leading-7 text-mist">
              Latest available version: {version}
            </p>
            <a href={updateUrl} className="btn-primary mt-7 inline-flex items-center justify-center" aria-label={`Download the last ORBIT update version ${version}`}>
              Download the Last Update · v{version}
            </a>
            <p className="mt-4 text-xs leading-6 text-zinc-500">
              Close ORBIT and run this version-specific update installer over your current installation. No need to uninstall.
            </p>
          </article>
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/features" className="btn-ghost">Explore features</Link>
          <Link href="/pricing" className="btn-primary">View plans</Link>
        </div>
      </section>
    </Page>
  );
}
