"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getMemorizedPages, getReviewQueue, markReviewed, toggleMemorized, MemorizedPage } from "@/lib/hifz";

export default function HifzPage() {
  const [pages, setPages] = useState<MemorizedPage[]>([]);
  const [queue, setQueue] = useState<MemorizedPage[]>([]);

  const refresh = () => {
    setPages(getMemorizedPages());
    setQueue(getReviewQueue());
  };

  useEffect(() => {
    refresh();
    const handler = () => refresh();
    window.addEventListener("hifz-changed", handler);
    return () => window.removeEventListener("hifz-changed", handler);
  }, []);

  const handleReviewed = (p: MemorizedPage) => {
    markReviewed(p.page);
    refresh();
  };

  const handleRemove = (p: MemorizedPage) => {
    toggleMemorized(p.page, p.surahId, p.surahName);
    refresh();
  };

  const formatDate = (ts: number) => {
    const d = new Date(ts);
    return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
  };

  const daysAgo = (ts: number) => {
    const diff = Math.floor((Date.now() - ts) / (24 * 60 * 60 * 1000));
    if (diff === 0) return "اليوم";
    if (diff === 1) return "أمس";
    return `قبل ${diff} يوم`;
  };

  const grouped = pages.reduce((acc, p) => {
    acc[p.surahName] = acc[p.surahName] || [];
    acc[p.surahName].push(p);
    return acc;
  }, {} as Record<string, MemorizedPage[]>);

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      <div className="text-center mb-6 fade-in">
        <div className="inline-flex items-center gap-2 bg-[var(--gold-light)] text-[var(--gold-dark)] px-4 py-1 rounded-full text-xs font-medium mb-3">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
          </svg>
          متابعة الحفظ
        </div>
        <h1 className="text-3xl font-bold text-[var(--primary-dark)]">حفظي</h1>
        <p className="text-[var(--text-muted)] text-sm mt-1">صفحاتي المحفوظة وجدول المراجعة الدوري</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-6">
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-4">
          <p className="text-xs text-[var(--text-muted)]">الصفحات المحفوظة</p>
          <p className="text-3xl font-bold text-[var(--primary-dark)]">{pages.length}</p>
          <p className="text-xs text-[var(--gold-dark)]">{((pages.length / 604) * 100).toFixed(1)}% من المصحف</p>
        </div>
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-4">
          <p className="text-xs text-[var(--text-muted)]">للمراجعة الآن</p>
          <p className="text-3xl font-bold text-[var(--gold-dark)]">{queue.length}</p>
          <p className="text-xs text-[var(--text-muted)]">صفحة</p>
        </div>
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-4 col-span-2 md:col-span-1">
          <p className="text-xs text-[var(--text-muted)]">السور المُتقَنة</p>
          <p className="text-3xl font-bold text-[var(--primary-dark)]">{Object.keys(grouped).length}</p>
          <p className="text-xs text-[var(--text-muted)]">سورة فيها صفحات محفوظة</p>
        </div>
      </div>

      {queue.length > 0 && (
        <div className="bg-gradient-to-l from-[var(--gold-dark)] to-[var(--gold)] text-white rounded-2xl p-5 mb-6">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-lg font-bold">جدول مراجعة اليوم</h2>
              <p className="text-xs opacity-90">المراجعة الذكية: 1 يوم → 3 → 7 → 14 → 30 → 60</p>
            </div>
            <span className="bg-white/20 px-3 py-1 rounded-full text-sm font-bold">{queue.length}</span>
          </div>
          <div className="space-y-2">
            {queue.slice(0, 5).map((p) => (
              <div key={p.page} className="bg-white/10 backdrop-blur rounded-xl p-3 flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <p className="font-bold">صفحة {p.page} — {p.surahName}</p>
                  <p className="text-xs opacity-90">آخر مراجعة: {p.lastReviewedAt ? daysAgo(p.lastReviewedAt) : "لم تراجَع بعد"} • مراجعات: {p.reviewCount}</p>
                </div>
                <div className="flex gap-1">
                  <Link href={`/page/${p.page}`} className="bg-white text-[var(--gold-dark)] px-3 py-1.5 rounded-lg text-xs font-bold">
                    افتح
                  </Link>
                  <button type="button" onClick={() => handleReviewed(p)} className="bg-[var(--primary-dark)] text-white px-3 py-1.5 rounded-lg text-xs">
                    راجعت
                  </button>
                </div>
              </div>
            ))}
            {queue.length > 5 && (
              <p className="text-xs opacity-80 text-center mt-2">و {queue.length - 5} صفحة أخرى</p>
            )}
          </div>
        </div>
      )}

      {pages.length === 0 ? (
        <div className="text-center py-16 bg-[var(--card)] rounded-2xl border border-[var(--border)]">
          <svg className="w-16 h-16 mx-auto text-[var(--text-muted)] mb-4 opacity-50" fill="currentColor" viewBox="0 0 24 24">
            <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
          </svg>
          <p className="text-[var(--text-muted)] mb-4">لم تعلّم أي صفحة كمحفوظة بعد</p>
          <p className="text-xs text-[var(--text-muted)] mb-4">
            افتح أي آية في المصحف واضغط &quot;علّم كمحفوظة&quot; لإضافة صفحتها هنا
          </p>
          <Link href="/page/1" className="inline-block px-5 py-2 bg-[var(--primary)] text-white rounded-lg text-sm">افتح المصحف</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {Object.entries(grouped).map(([surahName, items]) => (
            <div key={surahName} className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-4">
              <h3 className="text-lg font-bold text-[var(--primary-dark)] mb-3">{surahName}</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {items.sort((a, b) => a.page - b.page).map((p) => (
                  <div key={p.page} className="bg-[var(--card-hover)] rounded-xl p-3 flex items-center justify-between">
                    <div>
                      <p className="font-bold text-[var(--foreground)]">صفحة {p.page}</p>
                      <p className="text-[10px] text-[var(--text-muted)]">حُفظت {formatDate(p.memorizedAt)} • مراجعات {p.reviewCount}</p>
                    </div>
                    <div className="flex gap-1">
                      <Link href={`/page/${p.page}`} className="w-7 h-7 rounded bg-[var(--primary)] text-white flex items-center justify-center text-xs">
                        <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M21 5c-1.11-.35-2.33-.5-3.5-.5-1.95 0-4.05.4-5.5 1.5-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 20.45 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5 1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1.05.1.05.15.05.25.05.25 0 .5-.25.5-.5V6c-.6-.45-1.25-.75-2-1z" />
                        </svg>
                      </Link>
                      <button type="button" onClick={() => handleRemove(p)} className="w-7 h-7 rounded bg-[var(--danger)]/10 text-[var(--danger)] flex items-center justify-center" aria-label="حذف">
                        <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
