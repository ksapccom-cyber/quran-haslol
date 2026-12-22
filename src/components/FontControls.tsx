"use client";

import { useReadingFont } from "@/lib/fontScale";

/**
 * أزرار التحكم بحجم خط القراءة (المصحف / التلاوة / الأذكار) — الحجم محفوظ تلقائياً.
 */
export default function FontControls({ compact = false }: { compact?: boolean }) {
  const { size, increase, decrease, reset, canIncrease, canDecrease } = useReadingFont();
  const pct = Math.round((size / 26) * 100);

  const btn =
    "flex items-center justify-center rounded-full bg-[var(--card)] border border-[var(--border)] text-[var(--foreground)] shadow-sm transition-all active:scale-95 disabled:opacity-40 disabled:pointer-events-none hover:bg-[var(--card-hover)]";

  return (
    <div className="inline-flex items-center gap-2" role="group" aria-label="التحكم بحجم الخط">
      <button
        type="button"
        onClick={decrease}
        disabled={!canDecrease}
        className={`${btn} ${compact ? "w-9 h-9 text-sm" : "w-11 h-11 text-base"}`}
        aria-label="تصغير الخط"
        title="تصغير الخط"
      >
        أ−
      </button>
      <button
        type="button"
        onClick={reset}
        className={`${compact ? "min-w-[52px] h-9 text-xs" : "min-w-[64px] h-11 text-sm"} px-2 rounded-full bg-[var(--gold-light)] text-[var(--gold-dark)] font-bold shadow-sm transition-all active:scale-95`}
        aria-label="إعادة حجم الخط الافتراضي"
        title="الحجم الافتراضي"
      >
        {pct}٪
      </button>
      <button
        type="button"
        onClick={increase}
        disabled={!canIncrease}
        className={`${btn} ${compact ? "w-9 h-9 text-sm" : "w-11 h-11 text-base"}`}
        aria-label="تكبير الخط"
        title="تكبير الخط"
      >
        أ+
      </button>
    </div>
  );
}
