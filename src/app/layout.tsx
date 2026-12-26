import type { Metadata, Viewport } from "next";
import "@fontsource-variable/montserrat/wght.css";
import "./globals.css";
import { StoreProvider } from "@/components/Store";
import { Aurora } from "@/components/ui/Aurora";
import { Header } from "@/components/Header";
import { CompareTray } from "@/components/CompareTray";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  openGraph: { siteName: "PickMyPhone", type: "website", locale: "en_IN" },
  twitter: { card: "summary_large_image" },
  title: "PickMyPhone – Find the phone made for you",
  description: "Answer a few simple questions and get a personalised, explained shortlist of smartphones that fit your budget and the way you use your phone.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0c0d10" };

const themeScript = `try{var t=localStorage.getItem('pmp:theme');document.documentElement.dataset.theme=t==='light'?'light':'dark'}catch(e){document.documentElement.dataset.theme='dark'}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body>
        <Aurora />
        <StoreProvider>
          <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-accent focus:px-3 focus:py-2 focus:text-accent-fg">Skip to content</a>
          <Header />
          <main id="main">{children}</main>
          <CompareTray />
        </StoreProvider>
      </body>
    </html>
  );
}
