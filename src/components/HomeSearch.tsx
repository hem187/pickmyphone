"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { SearchInput } from "./ui/SearchInput";

export function HomeSearch({ examples }: { examples: string[] }) {
  const [q, setQ] = useState("");
  const router = useRouter();
  return <SearchInput id="home-search" label="Search phones by name, brand or processor" value={q} onChange={setQ} examples={examples} onSubmit={(v) => router.push(v ? `/explore?q=${encodeURIComponent(v)}` : "/explore")} className="w-full sm:w-80" />;
}
