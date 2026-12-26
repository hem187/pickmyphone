import Link from "next/link";
import type { Phone } from "@/lib/types";
import { stockNote } from "@/lib/specs";
import { inr } from "@/lib/format";
import { PhoneArt } from "./PhoneArt";
import { CompareButton } from "./CompareButton";

/** Phone summary used in grids on the home and explore pages. */
export type TilePhone = Pick<Phone, "id" | "brand" | "model" | "color" | "imageUrl" | "priceInr" | "inStock" | "retired">;

export function PhoneTile({ phone: p, rating, detail }: { phone: TilePhone; rating: number; detail: string }) {
  return (
    <article className="relative flex h-full flex-col rounded-3xl border border-line bg-card/75 p-4">
      <div className="flex gap-4">
        <div className="grid w-24 shrink-0 place-items-center rounded-2xl bg-bg2 py-4"><PhoneArt color={p.color} brand={p.brand} imageUrl={p.imageUrl} alt="" className="h-32 w-auto" /></div>
        <div className="min-w-0 pt-1">
          <p className="text-sm text-muted">{p.brand}</p>
          <h3 className="text-lg font-semibold leading-tight"><Link href={`/phone/${p.id}`} className="after:absolute after:inset-0 after:rounded-3xl">{p.model}</Link></h3>
          <p className="mt-2 text-lg font-semibold tabular-nums">{inr(p.priceInr)}</p>
          {stockNote(p) && <p className="text-sm text-warn">{stockNote(p)}</p>}
          <p className="mt-1 text-sm text-muted">{detail}</p>
        </div>
      </div>
      <div className="mt-auto flex items-center justify-between gap-3 pt-4">
        <p className="text-sm text-muted">Rated <span className="text-base font-semibold tabular-nums text-fg">{rating.toFixed(1)}</span>/10</p>
        <div className="relative z-10"><CompareButton id={p.id} name={p.model} small /></div>
      </div>
    </article>
  );
}
