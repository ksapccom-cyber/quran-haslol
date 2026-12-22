"use client";

import { useEffect, useRef, useState } from "react";
import { athkarCategories, Dhikr } from "@/data/athkar";
import { dhikrBenefits, generalBenefits } from "@/data/benefits";
import { useReadingFont } from "@/lib/fontScale";
import FontControls from "@/components/FontControls";

const COUNTERS_KEY = "athkar_counters_v1";
const CUSTOM_KEY = "my_athkar_v1";
const MY_CATEGORY = "my";
const COUNT_PRESETS = [1, 3, 7, 10, 33, 100, 500, 1000];

interface CustomDhikr {
  id: string;
  text: string;
  count: number;
  note?: string;
}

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
  my: (
    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
  ),
};

function loadJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function AthkarPage() {
  const [activeCategory, setActiveCategory] = useState(athkarCategories[0].id);
  const [counters, setCounters] = useState<Record<string, number>>({});
  const [customItems, setCustomItems] = useState<CustomDhikr[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [newText, setNewText] = useState("");
  const [newCount, setNewCount] = useState(33);
  const [newNote, setNewNote] = useState("");
  const [formError, setFormError] = useState("");
  const textRef = useRef<HTMLTextAreaElement>(null);
  const formRef = useRef<HTMLDivElement>(null);
  const { size: fontSize } = useReadingFont();

  useEffect(() => {
    setCounters(loadJSON<Record<string, number>>(COUNTERS_KEY, {}));
    setCustomItems(loadJSON<CustomDhikr[]>(CUSTOM_KEY, []));
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(COUNTERS_KEY, JSON.stringify(counters));
    } catch { /* silent */ }
  }, [counters, loaded]);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(CUSTOM_KEY, JSON.stringify(customItems));
    } catch { /* silent */ }
  }, [customItems, loaded]);

  const isMy = activeCategory === MY_CATEGORY;
  const category = athkarCategories.find((c) => c.id === activeCategory);
  const items: Dhikr[] = isMy
    ? customItems.map((c) => ({ id: Number(c.id) || 0, text: c.text, count: c.count, benefit: c.note, source: "ذكر خاص" }))
    : (category?.items ?? []);

  const keyOf = (id: number | string) => `${activeCategory}-${id}`;
  const getCount = (id: number | string) => counters[keyOf(id)] || 0;

  const increment = (id: number | string) => {
    const key = keyOf(id);
    setCounters((prev) => ({ ...prev, [key]: (prev[key] || 0) + 1 }));
    try {
      navigator.vibrate?.(15);
    } catch { /* iOS لا يدعم الاهتزاز */ }
  };

  const reset = (id: number | string) => {
    const key = keyOf(id);
    setCounters((prev) => ({ ...prev, [key]: 0 }));
  };

  const resetAll = () => {
    setCounters((prev) => {
      const cleared: Record<string, number> = {};
      Object.keys(prev).forEach((k) => {
        if (!k.startsWith(`${activeCategory}-`)) cleared[k] = prev[k];
      });
      return cleared;
    });
  };

  const openAddForm = () => {
    setActiveCategory(MY_CATEGORY);
    setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      textRef.current?.focus({ preventScroll: true });
    }, 80);
  };

  const addCustom = () => {
    const text = newText.trim();
    if (!text) {
      setFormError("اكتب نص الذكر أولاً");
      return;
    }
    const count = Math.min(9999, Math.max(1, parseInt(String(newCount), 10) || 1));
    const item: CustomDhikr = {
      id: String(Date.now()),
      text,
      count,
      note: newNote.trim() || undefined,
    };
    setCustomItems((prev) => [item, ...prev]);
    setNewText("");
    setNewNote("");
    setNewCount(33);
    setFormError("");
  };

  const deleteCustom = (id: string) => {
    setCustomItems((prev) => prev.filter((c) => c.id !== id));
    setCounters((prev) => {
      const next = { ...prev };
      delete next[`${MY_CATEGORY}-${id}`];
      return next;
    });
  };

  const tabs = [
    ...athkarCategories.map((c) => ({ id: c.id, name: c.name })),
    { id: MY_CATEGORY, name: "أذكاري الخاصة" },
  ];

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
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <FontControls />
          <button
            type="button"
            onClick={openAddForm}
            className="px-4 h-11 rounded-full bg-[var(--primary)] text-white text-sm font-bold shadow-md active:scale-95 transition-transform inline-flex items-center gap-1.5"
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" /></svg>
            أضف ذكرك الخاص
          </button>
        </div>
        <p className="text-[11px] text-[var(--text-muted)] mt-2">التحكم بالخط يطبَّق هنا وفي المصحف والتلاوة، ويُحفظ تلقائياً</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mb-6">
        {tabs.map((c) => (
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
            {c.id === MY_CATEGORY && customItems.length > 0 && (
              <span className="text-[10px] opacity-80">{customItems.length} ذكر</span>
            )}
          </button>
        ))}
      </div>

      {isMy && (
        <div
          ref={formRef}
          className="bg-[var(--card)] border-2 border-dashed border-[var(--gold)] rounded-2xl p-4 mb-4 space-y-3 fade-in"
        >
          <h2 className="font-bold text-[var(--primary-dark)]">أضف ذكرك الخاص وعدد مراته</h2>
          <textarea
            ref={textRef}
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            rows={3}
            placeholder="اكتب الذكر أو الدعاء هنا... مثال: اللهم ارزقني حفظ كتابك والعمل به"
            className="w-full px-3 py-2.5 border border-[var(--border)] rounded-xl text-base bg-[var(--card)] text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)] resize-none"
          />
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="custom-count" className="text-sm text-[var(--foreground)]">عدد المرات:</label>
            <input
              id="custom-count"
              type="number"
              inputMode="numeric"
              min={1}
              max={9999}
              value={newCount}
              onChange={(e) => setNewCount(parseInt(e.target.value, 10) || 1)}
              className="w-24 px-3 py-2 border border-[var(--border)] rounded-lg text-base bg-[var(--card)] text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-center"
            />
            <div className="flex flex-wrap gap-1.5">
              {COUNT_PRESETS.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setNewCount(n)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                    newCount === n
                      ? "bg-[var(--primary)] text-white"
                      : "bg-[var(--card-hover)] text-[var(--foreground)]"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
          <input
            type="text"
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder="ملاحظة أو فائدة (اختياري)..."
            className="w-full px-3 py-2.5 border border-[var(--border)] rounded-xl text-base bg-[var(--card)] text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
          />
          {formError && <p className="text-sm text-[var(--danger)]">{formError}</p>}
          <button
            type="button"
            onClick={addCustom}
            className="w-full py-3 bg-[var(--primary)] text-white rounded-xl font-bold active:scale-[0.98] transition-transform"
          >
            إضافة الذكر
          </button>
          <p className="text-[11px] text-[var(--text-muted)]">يُحفظ ذكرك وعدادُه في جهازك حتى بعد إغلاق التطبيق</p>
        </div>
      )}

      <div className="bg-gradient-to-l from-[var(--primary-dark)] to-[var(--primary)] text-white rounded-2xl p-4 mb-4 flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center backdrop-blur">
            {categoryIcons[activeCategory]}
          </div>
          <div>
            <h2 className="text-xl font-bold">{isMy ? "أذكاري الخاصة" : category?.name}</h2>
            <p className="text-xs opacity-90 mt-1">
              {isMy ? "أذكارك التي أضفتها بنفسك مع عداد مراتها" : category?.description}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={resetAll}
          className="bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg text-sm transition-colors flex items-center gap-2 backdrop-blur"
        >
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M17.65 6.35A7.958 7.958 0 0012 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0112 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z" />
          </svg>
          إعادة الكل
        </button>
      </div>

      {isMy && customItems.length === 0 ? (
        <div className="text-center py-10 bg-[var(--card)] border border-[var(--border)] rounded-2xl mb-4">
          <p className="text-[var(--text-muted)] text-sm mb-1">لا أذكار خاصة بعد</p>
          <p className="text-xs text-[var(--text-muted)]">أضف أول ذكر لك من النموذج بالأعلى وحدّد عدد مراته</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((dhikr, idx) => {
            const custom = isMy ? customItems[idx] : undefined;
            const idKey: number | string = custom ? custom.id : dhikr.id;
            const count = getCount(idKey);
            const complete = count >= dhikr.count;
            const benefit = dhikr.benefit || (!isMy ? dhikrBenefits[`${activeCategory}:${dhikr.id}`] : undefined);
            return (
              <div
                key={String(idKey) + idx}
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
                    {custom && (
                      <button
                        type="button"
                        onClick={() => deleteCustom(custom.id)}
                        className="text-[11px] text-[var(--danger)] bg-[var(--danger)]/10 px-2 py-1 rounded-full font-bold"
                      >
                        حذف
                      </button>
                    )}
                  </div>
                </div>
                <p
                  className="quran-text leading-relaxed text-[var(--foreground)] mb-3 border-r-4 border-[var(--gold)] pr-3"
                  style={{ fontSize: `${fontSize}px` }}
                >
                  {dhikr.text}
                </p>
                {benefit && (
                  <p className="text-xs text-[var(--text-muted)] italic mb-3 bg-[var(--card-hover)] p-2 rounded flex items-start gap-2">
                    <svg className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[var(--gold)]" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 2L1 21h22L12 2zm0 3.83L19.17 19H4.83L12 5.83zM11 16h2v2h-2v-2zm0-6h2v5h-2v-5z" />
                    </svg>
                    <span>
                      <span className="not-italic font-bold text-[var(--primary-dark)]">الفائدة: </span>
                      {benefit}
                    </span>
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
                    type="button"
                    onClick={() => reset(idKey)}
                    className="w-8 h-8 rounded-full bg-[var(--card-hover)] text-[var(--text-muted)] hover:text-[var(--danger)] flex items-center justify-center"
                    aria-label="إعادة"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M17.65 6.35A7.958 7.958 0 0012 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0112 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => increment(idKey)}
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
      )}

      <section className="mt-10">
        <h2 className="text-2xl font-bold text-[var(--primary-dark)] mb-1 text-center">فوائد الأذكار</h2>
        <p className="text-xs text-[var(--text-muted)] text-center mb-4">
          فضل الذكر من السنة النبوية — من كتاب حصن المسلم والمصادر المفتوحة
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {generalBenefits.map((b) => (
            <article key={b.title} className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-4">
              <h3 className="font-bold text-[var(--primary-dark)] mb-1.5 flex items-start gap-2">
                <svg className="w-4 h-4 shrink-0 mt-1 text-[var(--gold-dark)]" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
                {b.title}
              </h3>
              <p className="text-sm text-[var(--foreground)] leading-relaxed mb-2">{b.text}</p>
              <p className="text-[11px] text-[var(--gold-dark)] font-medium">{b.source}</p>
            </article>
          ))}
        </div>
        <p className="text-[10px] text-[var(--text-muted)] text-center mt-4">
          المصادر: حصن المسلم (sunnah.com/hisn) — بيانات مفتوحة من مستودع athkar-api المبني على حصن المسلم (GitHub: MohAlkurdi/athkar-api، المصدر pr-Mais/noor)
        </p>
      </section>
    </div>
  );
}
