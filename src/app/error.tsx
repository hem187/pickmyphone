"use client";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (<div role="alert" className="mx-auto max-w-xl px-4 py-32 text-center"><h1 className="text-4xl font-bold">Something went wrong</h1><p className="mt-3 text-muted">Please try again.</p><button onClick={reset} className="mt-6 rounded-full bg-accent px-6 py-3 font-semibold text-accent-fg">Retry</button></div>);
}
