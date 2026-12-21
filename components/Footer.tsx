import Link from "next/link";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="mt-24 border-t border-white/10">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-12 md:flex-row md:justify-between">
        <div className="max-w-xs">
          <div className="flex items-center gap-2.5 font-display font-semibold"><Logo size={24} /> ORBIT</div>
          <p className="mt-3 text-sm text-mist">Keep what you know. Find it when you need it.</p>
        </div>
        <div className="flex gap-16 text-sm">
          <ul className="space-y-2.5 text-mist">
            <li className="font-medium text-white">Product</li>
            <li><Link href="/features" className="hover:text-white">Features</Link></li>
            <li><Link href="/pricing" className="hover:text-white">Pricing</Link></li>
            <li><Link href="/dashboard" className="hover:text-white">Dashboard</Link></li>
          </ul>
          <ul className="space-y-2.5 text-mist">
            <li className="font-medium text-white">Company</li>
            <li><Link href="/about" className="hover:text-white">About</Link></li>
            <li><Link href="/privacy" className="hover:text-white">Privacy Policy</Link></li>
            <li><Link href="/terms" className="hover:text-white">Terms of Service</Link></li>
          </ul>
        </div>
      </div>
      <p className="border-t border-white/5 py-5 text-center text-xs text-zinc-500">© {new Date().getFullYear()} ORBIT</p>
    </footer>
  );
}
