"use client";

import { useEffect, useState, useMemo } from "react";
import { applyTajweedColors } from "@/lib/tajweed";

interface QuranTextProps {
  verses: { number: number; text: string; page?: number; juz?: number }[];
  showTajweed?: boolean;
  fontSize?: number;
  showPageMarks?: boolean;
}

export default function QuranText({ verses, showTajweed = false, fontSize = 28, showPageMarks = true }: QuranTextProps) {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    setIsMobile(window.innerWidth < 640);
    const handler = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);

  const effectiveFontSize = isMobile ? Math.min(fontSize, 22) : fontSize;

  const elements: React.ReactNode[] = [];
  let lastPage = 0;

  for (let i = 0; i < verses.length; i++) {
    const verse = verses[i];
    if (showPageMarks && verse.page && verse.page !== lastPage && lastPage !== 0) {
      elements.push(
        <div key={`page-${verse.page}`} className="w-full text-center my-4 py-2 border-t border-b border-[var(--gold-light)]">
          <span className="text-xs text-[var(--gold-dark)] px-3">﴿ ﴾ صفحة {verse.page}</span>
        </div>
      );
    }
    lastPage = verse.page || 0;

    const renderedText = showTajweed ? applyTajweedColors(verse.text) : verse.text;

    elements.push(
      <span key={verse.number} data-ayah={verse.number} className="inline group relative fade-in whitespace-normal">
        <span
          className={showTajweed ? "tajweed-active" : ""}
          dangerouslySetInnerHTML={{ __html: renderedText }}
        />
        <span className="ayah-number" />
      </span>
    );
  }

  return (
    <div className="quran-text leading-[2.5]" style={{ fontSize: `${effectiveFontSize}px` }}>
      {elements}
    </div>
  );
}
