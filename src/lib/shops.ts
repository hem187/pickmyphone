import { fullName } from "@/components/name";

/** Optional affiliate ids. Without them these are ordinary search links that earn nothing. */
const AMAZON_TAG = process.env.NEXT_PUBLIC_AMAZON_TAG;
const FLIPKART_ID = process.env.NEXT_PUBLIC_FLIPKART_AFFID;
export const earnsCommission = !!(AMAZON_TAG || FLIPKART_ID);

export function shopLinks(p: { brand: string; model: string }): { shop: string; href: string; paid: boolean }[] {
  const q = encodeURIComponent(fullName(p));
  return [
    { shop: "Amazon", href: `https://www.amazon.in/s?k=${q}${AMAZON_TAG ? `&tag=${encodeURIComponent(AMAZON_TAG)}` : ""}`, paid: !!AMAZON_TAG },
    { shop: "Flipkart", href: `https://www.flipkart.com/search?q=${q}${FLIPKART_ID ? `&affid=${encodeURIComponent(FLIPKART_ID)}` : ""}`, paid: !!FLIPKART_ID },
  ];
}
