"use client";

import { useState, useEffect } from "react";

const STARTING_COUNT = 100;
const NAMESPACE = "quran-haslol";
const KEY = "global-visits-v1";

export default function VisitorCounter() {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    // Fetch with a timeout so a slow/blocked request never leaves the counter
    // stuck on null (which would make it invisible forever).
    const fetchWithTimeout = async (url: string, options?: RequestInit) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6000);
      try {
        return await fetch(url, { ...options, signal: controller.signal });
      } finally {
        clearTimeout(timer);
      }
    };

    const run = async () => {
      const visited = localStorage.getItem("vc_seen_v2");
      try {
        const url = visited
          ? `https://abacus.jasoncameron.dev/get/${NAMESPACE}/${KEY}`
          : `https://abacus.jasoncameron.dev/hit/${NAMESPACE}/${KEY}`;
        const res = await fetchWithTimeout(url);
        if (!res.ok) throw new Error("counter unreachable");
        const data = await res.json();
        const value = typeof data.value === "number" ? data.value : 0;
        setCount(STARTING_COUNT + value);
        if (!visited) localStorage.setItem("vc_seen_v2", "1");
      } catch {
        try {
          const endpoint = visited ? "GET" : "POST";
          const res = await fetchWithTimeout("/api/count", { method: endpoint });
          const data = await res.json();
          setCount(STARTING_COUNT + (data.count || 0));
          if (!visited) localStorage.setItem("vc_seen_v2", "1");
        } catch {
          // Last resort: always render something rather than nothing.
          setCount(STARTING_COUNT);
        }
      }
    };
    run();
  }, []);

  if (count === null) return null;

  return (
    <div className="text-center text-[var(--text-muted)] text-xs mt-2 opacity-90 flex items-center justify-center gap-1.5">
      <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M12 4.5C7 4.5 2.73 7.61 1 12c1.73 4.39 6 7.5 11 7.5s9.27-3.11 11-7.5c-1.73-4.39-6-7.5-11-7.5zM12 17c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0-8c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3-1.34-3-3-3z" />
      </svg>
      عدد الزوار: <span className="font-bold text-[var(--primary)]">{count.toLocaleString("ar-SA")}</span>
    </div>
  );
}
