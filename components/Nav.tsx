import Link from "next/link";
import { Logo } from "./Logo";

const links = [
  { href: "/features", label: "المميزات" },
  { href: "/download", label: "التحميل" },
  { href: "/updates", label: "التحديثات" },
  { href: "/pricing", label: "الاشتراكات" },
  { href: "/about", label: "عن ORBIT" },
];

export function Nav() {
  return (
    <header>
      <nav
        className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5"
        aria-label="القائمة الرئيسية"
      >
        <Link
          href="/"
          className="flex items-center gap-2.5 font-display text-lg font-semibold tracking-wide"
        >
          <Logo /> ORBIT
        </Link>

        <ul className="hidden items-center gap-7 text-sm text-mist md:flex">
          {links.map((link) => (
            <li key={link.href}>
              <Link href={link.href}>{link.label}</Link>
            </li>
          ))}
        </ul>

        <Link href="/download">تحميل ORBIT</Link>
      </nav>

      <ul className="mx-auto flex max-w-6xl gap-5 overflow-x-auto px-5 pb-3 text-xs text-mist md:hidden">
        {links.map((link) => (
          <li key={link.href} className="shrink-0">
            <Link href={link.href}>{link.label}</Link>
          </li>
        ))}
      </ul>
    </header>
  );
}
