import type { IndexPhone, SiteIndex } from "@/app/api/index/route";

export type { IndexPhone };

let index: Promise<SiteIndex> | undefined;

/** Names, prices and pictures of every phone and processor, fetched once and only when a page needs them. */
export function loadIndex(): Promise<SiteIndex> {
  index ??= fetch("/api/index").then((r) => { if (!r.ok) throw new Error(`Index request failed: ${r.status}`); return r.json() as Promise<SiteIndex>; });
  index.catch(() => { index = undefined; }); // so the next try can succeed
  return index;
}
