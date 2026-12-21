import Link from "next/link";
import { Logo } from "./Logo";

const links = [
  { href: "/features", label: "Features" },
  { href: "/pricing", label: "Pricing" },
  { href: "/about", label: "About" },
];

export function Nav() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-black/60 backdrop-blur-xl">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5" aria-label="Main">
        <Link href="/" className="flex items-center gap-2.5 font-display text-lg font-semibold tracking-wide">
          <Logo /> ORBIT
        </Link>
        <ul className="hidden items-center gap-8 text-sm text-mist md:flex">
          {links.map((l) => (
            <li key={l.href}><Link className="transition-colors hover:text-white" href={l.href}>{l.label}</Link></li>
          ))}
        </ul>
        <div className="flex items-center gap-2">
          <Link href="/login" className="btn-ghost hidden sm:inline-flex">Log in</Link>
          <Link href="/register" className="btn-primary">Get started</Link>
        </div>
      </nav>
      <ul className="mx-auto flex max-w-6xl gap-6 px-5 pb-3 text-sm text-mist md:hidden">
        {links.map((l) => (
          <li key={l.href}><Link href={l.href}>{l.label}</Link></li>
        ))}
        <li><Link href="/login">Log in</Link></li>
      </ul>
    </header>
  );
}
