"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Moon, Sparkles, Sun } from "lucide-react";
import { useStore } from "./Store";
import { LiquidGlass } from "./ui/LiquidGlass";
import { NAV } from "./nav";
import { SiteSearch } from "./SiteSearch";

/**
 * Full width at the top of a page, then shrinks into a floating bar on scroll (Aceternity's Resizable Navbar).
 * The links are always on screen: in this bar from the md width up, in a tab bar along the bottom edge below it.
 */
export function Header() {
  const { theme, toggleTheme, compare } = useStore();
  const path = usePathname();
  const [small, setSmall] = useState(false);
  const [hover, setHover] = useState<string | null>(null);

  useEffect(() => {
    const f = () => setSmall(window.scrollY > 60);
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => window.removeEventListener("scroll", f);
  }, []);

  const active = (href: string) => path === href || path.startsWith(`${href}/`) || (href === "/explore" && path.startsWith("/phone/"));
  const count = compare.length > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[11px] font-bold text-accent-fg">{compare.length}</span>;

  const tab = (n: (typeof NAV)[number]) => (
    <li key={n.href}>
      <Link href={n.href} prefetch={true} aria-current={active(n.href) ? "page" : undefined} className={`flex flex-col items-center gap-1 rounded-2xl py-2 text-[11px] ${active(n.href) ? "bg-fg/10 font-semibold text-fg" : "text-muted"}`}>
        <span className="relative"><n.icon size={20} aria-hidden="true" className={active(n.href) ? "text-accent" : ""} />{n.href === "/compare" && count && <span className="absolute -right-4 -top-2">{count}</span>}</span>
        {n.label}
      </Link>
    </li>
  );

  return (
    <>
      <header className="sticky top-0 z-40 h-16 px-2 sm:px-4">
        <div className={`relative isolate mx-auto flex h-14 items-center justify-between rounded-full px-3 transition-[max-width,transform] duration-500 ease-out sm:px-4 ${small ? "max-w-[60rem] translate-y-2" : "max-w-6xl translate-y-1"}`}>
          {small && <LiquidGlass className="liquid-deep" />}
          <Link href="/" className="flex items-center gap-2.5 font-display text-lg font-semibold" aria-label="PickMyPhone home">
            {/* Rendered in Blender by design/logo.py */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.webp" alt="" width={180} height={240} className="h-10 w-auto -rotate-3 transition-transform duration-300 hover:rotate-3 hover:scale-110" />
            <span className="md:hidden lg:inline">PickMyPhone</span>
          </Link>
          <nav aria-label="Main" className="hidden items-center rounded-full border border-line bg-card/60 p-1 md:flex" onPointerLeave={() => setHover(null)}>
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} prefetch={true} onPointerEnter={() => setHover(n.href)} aria-current={active(n.href) ? "page" : undefined}
                className={`relative flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${active(n.href) ? "bg-fg/10 text-fg" : "text-muted hover:text-fg"}`}>
                {hover === n.href && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-fg/10" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
                <n.icon size={16} aria-hidden="true" className={`relative ${active(n.href) ? "text-accent" : ""}`} /><span className="relative">{n.label}</span>{n.href === "/compare" && count}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-1">
            <SiteSearch />
            <button onClick={toggleTheme} className="grid h-10 w-10 place-items-center rounded-full text-muted hover:text-fg" aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}>
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <Link href="/quiz?new=1" className="hidden whitespace-nowrap rounded-full bg-accent px-4 py-2 text-sm font-semibold text-accent-fg sm:block md:hidden lg:block">Find my phone</Link>
          </div>
        </div>
      </header>
      {path !== "/quiz" && (
        <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden">
          <ul className="relative isolate mx-auto grid max-w-md grid-cols-5 items-center gap-0.5 rounded-[1.75rem] p-1.5">
            <LiquidGlass className="liquid-deep" />
            {NAV.slice(0, 2).map(tab)}
            <li><Link href="/quiz?new=1" className="flex flex-col items-center gap-1 rounded-2xl bg-accent py-2 text-[11px] font-semibold text-accent-fg"><Sparkles size={20} aria-hidden="true" />Find mine</Link></li>
            {NAV.slice(2).map(tab)}
          </ul>
        </nav>
      )}
    </>
  );
}
