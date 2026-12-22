import Link from "next/link";
import { Page } from "@/components/Page";

export const metadata = {
  title: "Download ORBIT",
  description: "Download the official ORBIT Desktop app for Windows.",
};

const installerUrl =
  "https://github.com/ahmedmgamal678-lgtm/ORBIT/releases/download/desktop-latest/ORBIT-Setup-0.2.0.exe";

export default function DownloadPage() {
  return (
    <Page>
      <section className="mx-auto max-w-5xl px-5 py-20">
        <p className="text-xs tracking-[.25em] text-violet-300">OFFICIAL DOWNLOADS</p>
        <h1 className="mt-3 font-display text-4xl font-semibold sm:text-5xl">Download ORBIT</h1>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-mist">
          Get the official desktop experience for your Windows computer.
        </p>

        <div className="mt-12 grid gap-5 md:grid-cols-2">
          <article className="glass rounded-3xl p-7">
            <div className="text-3xl">▣</div>
            <h2 className="mt-5 font-display text-2xl font-semibold">ORBIT Desktop</h2>
            <p className="mt-3 text-sm leading-7 text-mist">
              Windows 10/11 · 64-bit · Installer package
            </p>
            <a
              href={installerUrl}
              className="btn-primary mt-7 inline-flex items-center justify-center"
              aria-label="Download ORBIT for Windows"
            >
              Download for Windows
            </a>
            <p className="mt-4 text-xs leading-6 text-zinc-500">
              If the installer is not available yet, the Windows build is still being prepared.
              The button will download the official installer as soon as the build is published.
            </p>
          </article>

          <article className="rounded-3xl border border-white/10 p-7">
            <div className="text-3xl">↻</div>
            <h2 className="mt-5 font-display text-2xl font-semibold">Updates and releases</h2>
            <p className="mt-3 text-sm leading-7 text-mist">
              Official Windows releases will be published here with the latest installer.
            </p>
            <a
              href="https://github.com/ahmedmgamal678-lgtm/ORBIT/releases"
              target="_blank"
              rel="noreferrer"
              className="btn-ghost mt-7 inline-flex"
            >
              View release history
            </a>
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
