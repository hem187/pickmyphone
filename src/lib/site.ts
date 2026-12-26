/** Address of the live site, used in the sitemap and link previews. Set NEXT_PUBLIC_SITE_URL before launch. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
