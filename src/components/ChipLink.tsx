import Link from "next/link";
import { findChip } from "@/lib/chips";

/** Chipset name, linked to its processor page when we have one. */
export function ChipLink({ chipset }: { chipset: string }) {
  const chip = findChip(chipset);
  return chip ? <Link href={`/processors/${chip.id}`} className="underline decoration-line underline-offset-4 hover:decoration-accent">{chipset}</Link> : <>{chipset}</>;
}
