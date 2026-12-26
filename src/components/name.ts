/** "Samsung Galaxy S25", but "OnePlus 13" rather than "OnePlus OnePlus 13". */
export function fullName(p: { brand: string; model: string }): string {
  if (/^(Moto |CMF |Narzo )/.test(p.model)) return p.model;
  return p.model.toLowerCase().startsWith(p.brand.toLowerCase()) ? p.model : `${p.brand} ${p.model}`;
}
