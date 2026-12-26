import Link from "next/link";

/** Pill link with a light travelling around its edge (Aceternity's Moving Border). Used for the one main action on a page. */
export function MovingBorderLink({ href, children, className = "" }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <Link href={href} className={`moving-border group relative inline-flex rounded-full p-[2px] transition-transform active:scale-[0.98] ${className}`}>
      <span className="relative inline-flex w-full items-center justify-center gap-2 rounded-full bg-accent px-7 py-3.5 text-base font-semibold text-accent-fg">{children}</span>
    </Link>
  );
}
