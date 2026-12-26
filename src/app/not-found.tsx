import Link from "next/link";
export default function NotFound() {
  return (<div className="mx-auto max-w-xl px-4 py-28 text-center"><h1 className="text-4xl font-bold">We couldn&apos;t find that page</h1><p className="mt-3 text-muted">The phone or page may have been moved.</p><Link href="/explore" className="mt-6 inline-block rounded-full bg-accent px-6 py-3 font-semibold text-accent-fg">Browse all phones</Link></div>);
}
