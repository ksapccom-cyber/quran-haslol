"use client";

import { useState } from "react";
import { athkarCategories } from "@/data/athkar";

const categoryIcons: Record<string, React.ReactNode> = {
  morning: (
    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
      <path d="M6.76 4.84l-1.8-1.79-1.41 1.41 1.79 1.79 1.42-1.41zM4 10.5H1v2h3v-2zm9-9.95h-2V3.5h2V.55zm7.45 3.91l-1.41-1.41-1.79 1.79 1.41 1.41 1.79-1.79zm-3.21 13.7l1.79 1.8 1.41-1.41-1.8-1.79-1.4 1.4zM20 10.5v2h3v-2h-3zm-8-5c-3.31 0-6 2.69-6 6s2.69 6 6 6 6-2.69 6-6-2.69-6-6-6zm-1 16.95h2V19.5h-2v2.95zm-7.45-3.91l1.41 1.41 1.79-1.8-1.41-1.41-1.79 1.8z" />
    </svg>
  ),
  evening: (
    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
      <path d="M9.37 5.51c-.18.64-.27 1.31-.27 1.99 0 4.08 3.32 7.4 7.4 7.4.68 0 1.35-.09 1.99-.27C17.45 17.19 14.93 19 12 19c-3.86 0-7-3.14-7-7 0-2.93 1.81-5.45 4.37-6.49zM12 3a9 9 0 109 9c0-.46-.04-.92-.1-1.36a5.389 5.389 0 01-4.4 2.26 5.403 5.403 0 01-3.14-9.8c-.44-.06-.9-.1-1.36-.1z" />
    </svg>
  ),
  sleep: (
    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
      <path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
    </svg>
  ),
  after_prayer: (
    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
      <path d="M2 22h20v-2H2v2zM6.5 9h11l-1.5 9h-8L6.5 9zM12 2L8 6h8l-4-4zM6 8h12l-1-3H7L6 8z" />
    </svg>
  ),
};

export default function AthkarPage() {
  const [activeCategory, setActiveCategory] = useState(athkarCategories[0].id);
  const [counters, setCounters] = useState<Record<string, number>>({});

  const category = athkarCategories.find((c) => c.id === activeCategory)!;

  const increment = (id: number) => {
    const key = `${activeCategory}-${id}`;
    setCounters((prev) => ({ ...prev, [key]: (prev[key] || 0) + 1 }));
  };

  const reset = (id: number) => {
    const key = `${activeCategory}-${id}`;
    setCounters((prev) => ({ ...prev, [key]: 0 }));
  };

  const getCount = (id: number) => counters[`${activeCategory}-${id}`] || 0;

  const resetAll = () => {
    const cleared: Record<string, number> = {};
    Object.keys(counters).forEach((k) => {
      if (!k.startsWith(`${activeCategory}-`)) cleared[k] = counters[k];
    });
    setCounters(cleared);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <div className="text-center mb-6 fade-in">
        <div className="inline-flex items-center gap-2 bg-[var(--gold-light)] text-[var(--gold-dark)] px-4 py-1 rounded-full text-xs font-medium mb-3">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2L4 5v6c0 5.55 3.84 10.74 8 12 4.16-1.26 8-6.45 8-12V5l-8-3z" />
          </svg>
          أذكار وأدعية
        </div>
        <h1 className="text-3xl font-bold text-[var(--primary-dark)]">حصن المسلم</h1>
        <p className="text-[var(--text-muted)] text-sm mt-1">أذكار الصباح والمساء والنوم والصلاة من السنة النبوية</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-6">
        {athkarCategories.map((c) => (
          <button
            key={c.id}
            onClick={() => setActiveCategory(c.id)}
            className={`p-3 rounded-xl text-sm font-medium transition-all duration-200 flex flex-col items-center gap-1 ${
              activeCategory === c.id
                ? "bg-[var(--primary)] text-white shadow-lg scale-105"
                : "bg-[var(--card)] border border-[var(--border)] text-[var(--foreground)] hover:bg-[var(--card-hover)]"
            }`}
          >
            <span className={activeCategory === c.id ? "text-white" : "text-[var(--gold-dark)]"}>
              {categoryIcons[c.id]}
            </span>
            <span>{c.name}</span>
          </button>
        ))}
      </div>

      <div className="bg-gradient-to-l from-[var(--primary-dark)] to-[var(--primary)] text-white rounded-2xl p-4 mb-4 flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center backdrop-blur">
            {categoryIcons[category.id]}
          </div>
          <div>
            <h2 className="text-xl font-bold">{category.name}</h2>
            <p className="text-xs opacity-90 mt-1">{category.description}</p>
          </div>
        </div>
        <button
          onClick={resetAll}
          className="bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg text-sm transition-colors flex items-center gap-2 backdrop-blur"
        >
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M17.65 6.35A7.958 7.958 0 0012 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0112 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z" />
          </svg>
          إعادة الكل
        </button>
      </div>

      <div className="space-y-3">
        {category.items.map((dhikr) => {
          const count = getCount(dhikr.id);
          const complete = count >= dhikr.count;
          return (
            <div
              key={dhikr.id}
              className={`bg-[var(--card)] border rounded-2xl p-4 transition-all duration-200 ${
                complete ? "border-[var(--success)] bg-[var(--success)]/5" : "border-[var(--border)]"
              }`}
            >
              <div className="flex items-start justify-between gap-3 mb-3 flex-wrap">
                {dhikr.source && (
                  <span className="text-xs bg-[var(--gold-light)] text-[var(--gold-dark)] px-2 py-1 rounded-full">
                    {dhikr.source}
                  </span>
                )}
                <div className="ml-auto flex items-center gap-2">
                  {complete && (
                    <span className="text-xs text-[var(--success)] flex items-center gap-1 font-medium">
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
                      </svg>
                      تم
                    </span>
                  )}
                  <span className="text-xs text-[var(--text-muted)]">المرات: {dhikr.count}</span>
                </div>
              </div>
              <p className="quran-text text-lg leading-relaxed text-[var(--foreground)] mb-3 border-r-4 border-[var(--gold)] pr-3">
                {dhikr.text}
              </p>
              {dhikr.benefit && (
                <p className="text-xs text-[var(--text-muted)] italic mb-3 bg-[var(--card-hover)] p-2 rounded flex items-start gap-2">
                  <svg className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[var(--gold)]" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 2L1 21h22L12 2zm0 3.83L19.17 19H4.83L12 5.83zM11 16h2v2h-2v-2zm0-6h2v5h-2v-5z" />
                  </svg>
                  <span>{dhikr.benefit}</span>
                </p>
              )}
              <div className="flex items-center justify-between gap-3">
                <div className="flex-1 bg-[var(--card-hover)] rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${complete ? "bg-[var(--success)]" : "bg-[var(--primary)]"}`}
                    style={{ width: `${Math.min(100, (count / dhikr.count) * 100)}%` }}
                  />
                </div>
                <button
                  onClick={() => reset(dhikr.id)}
                  className="w-8 h-8 rounded-full bg-[var(--card-hover)] text-[var(--text-muted)] hover:text-[var(--danger)] flex items-center justify-center"
                  aria-label="إعادة"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M17.65 6.35A7.958 7.958 0 0012 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0112 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z" />
                  </svg>
                </button>
                <button
                  onClick={() => increment(dhikr.id)}
                  disabled={complete}
                  className={`min-w-[90px] h-14 rounded-full font-bold text-lg transition-all duration-150 shadow-md active:scale-95 ${
                    complete
                      ? "bg-[var(--success)] text-white cursor-not-allowed"
                      : "bg-[var(--primary)] text-white hover:bg-[var(--primary-light)]"
                  }`}
                >
                  {count}/{dhikr.count}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
