"use client";

import { createContext, useContext, useEffect, useState } from "react";

// حجم خط المصحف/التلاوة بالبكسل — يُحفظ ويُطبَّق على نص القرآن فقط (وليس تكبير الصفحة)
const MIN = 16;
const MAX = 48;
const DEFAULT = 26;
const STEP = 2;
const KEY = "mushaf_font_px";

interface ReadingFontContextType {
  size: number;
  increase: () => void;
  decrease: () => void;
  reset: () => void;
  canIncrease: boolean;
  canDecrease: boolean;
}

const ReadingFontContext = createContext<ReadingFontContextType>({
  size: DEFAULT,
  increase: () => {},
  decrease: () => {},
  reset: () => {},
  canIncrease: true,
  canDecrease: true,
});

export function ReadingFontProvider({ children }: { children: React.ReactNode }) {
  const [size, setSize] = useState<number>(DEFAULT);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    try {
      const stored = parseInt(localStorage.getItem(KEY) || "");
      if (!Number.isNaN(stored) && stored >= MIN && stored <= MAX) setSize(stored);
    } catch { /* silent */ }
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    try { localStorage.setItem(KEY, String(size)); } catch { /* silent */ }
  }, [size, mounted]);

  const increase = () => setSize((s) => Math.min(MAX, s + STEP));
  const decrease = () => setSize((s) => Math.max(MIN, s - STEP));
  const reset = () => setSize(DEFAULT);

  return (
    <ReadingFontContext.Provider
      value={{ size, increase, decrease, reset, canIncrease: size < MAX, canDecrease: size > MIN }}
    >
      {children}
    </ReadingFontContext.Provider>
  );
}

export const useReadingFont = () => useContext(ReadingFontContext);
