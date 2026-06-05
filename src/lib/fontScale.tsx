"use client";

import { createContext, useContext, useEffect, useState } from "react";

const MIN = 14;
const MAX = 24;
const DEFAULT = 16;
const STEP = 1;
const KEY = "font_size_px";

interface FontScaleContextType {
  size: number;
  increase: () => void;
  decrease: () => void;
  reset: () => void;
  canIncrease: boolean;
  canDecrease: boolean;
}

const FontScaleContext = createContext<FontScaleContextType>({
  size: DEFAULT,
  increase: () => {},
  decrease: () => {},
  reset: () => {},
  canIncrease: true,
  canDecrease: true,
});

function apply(size: number) {
  document.documentElement.style.fontSize = `${size}px`;
}

export function FontScaleProvider({ children }: { children: React.ReactNode }) {
  const [size, setSize] = useState<number>(DEFAULT);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    let initial = DEFAULT;
    try {
      const stored = parseInt(localStorage.getItem(KEY) || "");
      if (!Number.isNaN(stored) && stored >= MIN && stored <= MAX) initial = stored;
    } catch { /* silent */ }
    setSize(initial);
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    apply(size);
    try { localStorage.setItem(KEY, String(size)); } catch { /* silent */ }
  }, [size, mounted]);

  const increase = () => setSize((s) => Math.min(MAX, s + STEP));
  const decrease = () => setSize((s) => Math.max(MIN, s - STEP));
  const reset = () => setSize(DEFAULT);

  return (
    <FontScaleContext.Provider
      value={{ size, increase, decrease, reset, canIncrease: size < MAX, canDecrease: size > MIN }}
    >
      {children}
    </FontScaleContext.Provider>
  );
}

export const useFontScale = () => useContext(FontScaleContext);
