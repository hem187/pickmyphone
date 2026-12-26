export function inr(n: number): string {
  return "₹" + new Intl.NumberFormat("en-IN").format(Math.round(n));
}
export function inrShort(n: number): string {
  if (n >= 100000) return `₹${(n / 100000).toFixed(n % 100000 === 0 ? 0 : 1)}L`;
  if (n >= 1000) return `₹${Math.round(n / 1000)}k`;
  return `₹${n}`;
}
export function cn(...v: (string | false | null | undefined)[]): string {
  return v.filter(Boolean).join(" ");
}
export function gb(n: number): string {
  return n >= 1024 ? `${n / 1024}TB` : `${n}GB`;
}
/** Lower-cases the first letter for use mid-sentence, but leaves "LCD", "4K" and "OLED" alone. */
export function midSentence(s: string): string {
  return /^[A-Z](?![A-Z])/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s;
}
