"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { useStore } from "./Store";
import { LiquidGlass } from "./ui/LiquidGlass";
import { PhoneArt } from "./PhoneArt";
import { fullName } from "./name";
import { loadIndex, type IndexPhone } from "./siteIndex";

/** Selected phones rise out of the bottom edge like a dock (after Aceternity's Floating Dock). */
export function CompareTray() {
  const { compare, toggleCompare, clearCompare, notice } = useStore();
  const path = usePathname();
  const [phones, setPhones] = useState<Record<string, IndexPhone>>({});
  const wanted = compare.length > 0;
  useEffect(() => { if (wanted) loadIndex().then((x) => setPhones(Object.fromEntries(x.phones.map((p) => [p.id, p]))), () => { /* the dock then shows plain drawings */ }); }, [wanted]);
  const show = compare.length > 0 && path !== "/compare" && path !== "/quiz";
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-50 flex flex-col items-center gap-2 px-3 pb-1 md:bottom-0 md:pb-3">
      <div role="status">
        <AnimatePresence>
          {notice && <motion.p key={notice} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-full bg-fg px-4 py-2 text-sm font-medium text-bg shadow-xl">{notice}</motion.p>}
        </AnimatePresence>
      </div>
      <AnimatePresence>
        {show && (
          <motion.div initial={{ y: 90, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 90, opacity: 0 }} transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="pointer-events-auto relative isolate flex items-end gap-3 rounded-[1.75rem] p-2.5" role="region" aria-label="Phones selected for comparison">
            <LiquidGlass />
            <ul className="flex items-end gap-2">
              <AnimatePresence initial={false}>
                {compare.map((id) => {
                  const p = phones[id], name = p ? fullName(p) : id;
                  return (
                    <motion.li layout key={id} initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} whileHover={{ y: -8, scale: 1.08 }} className="relative">
                      <Link href={`/phone/${id}`} title={name} className="grid h-14 w-12 place-items-center rounded-2xl bg-bg2">
                        <PhoneArt color={p?.color ?? "#666"} brand={p?.brand} imageUrl={p?.imageUrl} alt={name} className="h-11 w-auto" />
                      </Link>
                      <button onClick={() => toggleCompare(id)} aria-label={`Remove ${name} from comparison`} className="absolute -right-1.5 -top-1.5 grid h-6 w-6 place-items-center rounded-full border border-line bg-card text-muted hover:text-fg"><X size={12} /></button>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
            <div className="flex h-14 items-center gap-1">
              <button onClick={clearCompare} className="rounded-full px-3 py-2.5 text-sm text-muted hover:text-fg">Clear</button>
              {compare.length > 1
                ? <Link href="/compare" className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-fg">Compare {compare.length}</Link>
                : <span className="px-2 text-sm text-muted">Add one more</span>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
