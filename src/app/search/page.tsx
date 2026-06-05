"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { searchQuran, searchDeep, countOccurrences, fetchTafsir, normalizeArabic, SearchMatch } from "@/lib/quran-api";
import { surahs } from "@/data/surahs";
import Link from "next/link";
import VerseAudio from "@/components/VerseAudio";

type SearchMode = "fast" | "deep";

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchMatch[]>([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const [filterSurah, setFilterSurah] = useState(0);
  const [mode, setMode] = useState<SearchMode>("deep");
  const [selectedVerse, setSelectedVerse] = useState<SearchMatch | null>(null);
  const [tafsir, setTafsir] = useState("");
  const [tafsirLoading, setTafsirLoading] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [counts, setCounts] = useState<{ verses: number; occurrences: number } | null>(null);
  const [page, setPage] = useState(1);
  const PER_PAGE = 20;

  useEffect(() => {
    try {
      const h = JSON.parse(localStorage.getItem("search_history") || "[]");
      setHistory(h.slice(0, 8));
    } catch { /* silent */ }
  }, []);

  const handleSearch = useCallback(async (q?: string) => {
    const term = (q ?? query).trim();
    if (!term) return;
    setSearching(true);
    setSearched(true);
    setPage(1);
    setCounts(null);
    try {
      // النتائج أولاً وبشكل مستقل — حتى لو فشل العدّاد تبقى النتائج ظاهرة
      let matches = mode === "fast" ? await searchQuran(term) : await searchDeep(term);
      // لو لم يُرجع البحث السريع نتائج، جرّب البحث الشامل تلقائياً
      if (matches.length === 0 && mode === "fast") {
        matches = await searchDeep(term);
      }
      const filtered = filterSurah > 0 ? matches.filter((m) => m.surahId === filterSurah) : matches;
      setResults(filtered);

      const updated = [term, ...history.filter((h) => h !== term)].slice(0, 8);
      setHistory(updated);
      try { localStorage.setItem("search_history", JSON.stringify(updated)); } catch { /* silent */ }
    } catch {
      setResults([]);
    } finally {
      setSearching(false);
    }

    // العدّاد منفصل تماماً عن النتائج
    try {
      const c = await countOccurrences(term);
      setCounts(c);
    } catch {
      setCounts(null);
    }
  }, [query, mode, filterSurah, history]);

  const handleVerseClick = async (v: SearchMatch) => {
    setSelectedVerse(v);
    setTafsirLoading(true);
    setTafsir("");
    try {
      const text = await fetchTafsir(v.surahId, v.verseNumber);
      setTafsir(text || "لا يتوفر تفسير لهذه الآية");
    } catch {
      setTafsir("تعذر تحميل التفسير");
    }
    setTafsirLoading(false);
  };

  const highlightText = (text: string, q: string) => {
    const term = q.trim();
    if (!term) return text;
    const normalizedTarget = normalizeArabic(term);
    if (!normalizedTarget) return text;
    const parts: React.ReactNode[] = [];
    const chars = Array.from(text);
    const lengths = chars.map((ch) => normalizeArabic(ch).length);
    let i = 0;
    let key = 0;
    while (i < chars.length) {
      let acc = "";
      let len = 0;
      while (i + len < chars.length && acc.length < normalizedTarget.length) {
        acc += normalizeArabic(chars[i + len]);
        len += 1;
      }
      if (acc.startsWith(normalizedTarget)) {
        let consumed = 0;
        let collected = "";
        while (consumed < len && collected.length < normalizedTarget.length) {
          collected += normalizeArabic(chars[i + consumed]);
          consumed += 1;
        }
        parts.push(
          <mark key={key++} className="bg-[var(--gold)] text-[var(--primary-dark)] rounded px-0.5">
            {chars.slice(i, i + consumed).join("")}
          </mark>
        );
        i += consumed;
      } else {
        parts.push(chars[i]);
        i += 1;
      }
      void lengths;
    }
    return parts;
  };

  const paginatedResults = useMemo(() => {
    const start = (page - 1) * PER_PAGE;
    return results.slice(start, start + PER_PAGE);
  }, [results, page]);

  const totalPages = Math.ceil(results.length / PER_PAGE);
  const pageOptions = useMemo(() => Array.from({ length: totalPages }, (_, i) => i + 1), [totalPages]);

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      <div className="text-center mb-6 fade-in">
        <div className="inline-flex items-center gap-2 bg-[var(--gold-light)] text-[var(--gold-dark)] px-4 py-1 rounded-full text-xs font-medium mb-3">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M15.5 14h-.79l-.28-.27a6.471 6.471 0 001.48-5.34c-.47-2.78-2.79-5-5.59-5.34a6.505 6.505 0 00-7.27 7.27c.34 2.8 2.56 5.12 5.34 5.59a6.471 6.471 0 005.34-1.48l.27.28v.79l4.25 4.25c.41.41 1.08.41 1.49 0 .41-.41.41-1.08 0-1.49L15.5 14zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" />
          </svg>
          البحث في القرآن
        </div>
        <h1 className="text-3xl font-bold text-[var(--primary-dark)]">البحث المتقدم</h1>
        <p className="text-[var(--text-muted)] text-sm mt-1">ابحث عن كلمة، جزء منها، آية كاملة، أو انتقل إلى صفحة معينة</p>
      </div>

      <div className="bg-[var(--card)] rounded-2xl border border-[var(--border)] p-4 mb-6">
        <div className="flex gap-2 mb-3 flex-wrap">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") handleSearch(); }}
            placeholder="اكتب كلمة أو جزء منها أو آية... مثل: الرحمن، رحم، يا أيها الذين آمنوا"
            className="flex-1 min-w-[220px] px-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-sm"
            autoFocus
          />
          <button
            type="button"
            onClick={() => handleSearch()}
            disabled={searching || !query.trim()}
            className="px-6 py-3 bg-[var(--primary)] text-white rounded-xl text-sm font-medium hover:opacity-90 disabled:opacity-50 transition-opacity inline-flex items-center gap-2"
          >
            {searching ? (
              <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
            ) : (
              <>
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M15.5 14h-.79l-.28-.27a6.471 6.471 0 001.48-5.34c-.47-2.78-2.79-5-5.59-5.34a6.505 6.505 0 00-7.27 7.27c.34 2.8 2.56 5.12 5.34 5.59a6.471 6.471 0 005.34-1.48l.27.28v.79l4.25 4.25c.41.41 1.08.41 1.49 0 .41-.41.41-1.08 0-1.49L15.5 14zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" />
                </svg>
                بحث
              </>
            )}
          </button>
        </div>

        <div className="flex items-center gap-2 flex-wrap text-sm">
          <div className="flex items-center gap-1 bg-[var(--card-hover)] rounded-lg p-1">
            <button
              type="button"
              onClick={() => setMode("deep")}
              className={`px-3 py-1 rounded text-xs font-medium ${mode === "deep" ? "bg-[var(--primary)] text-white" : "text-[var(--text-muted)]"}`}
            >
              بحث شامل (يطابق جزء الكلمة)
            </button>
            <button
              type="button"
              onClick={() => setMode("fast")}
              className={`px-3 py-1 rounded text-xs font-medium ${mode === "fast" ? "bg-[var(--primary)] text-white" : "text-[var(--text-muted)]"}`}
            >
              بحث سريع (كلمة كاملة)
            </button>
          </div>

          <label htmlFor="filterSurah" className="sr-only">السورة</label>
          <select
            id="filterSurah"
            value={filterSurah}
            onChange={(e) => setFilterSurah(parseInt(e.target.value))}
            className="px-3 py-2 border border-[var(--border)] rounded-lg text-xs bg-[var(--card)] text-[var(--foreground)]"
          >
            <option value={0}>جميع السور</option>
            {surahs.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>

          <PageJump />

          {history.length > 0 && (
            <div className="flex items-center gap-1 flex-wrap mt-2 w-full">
              <span className="text-xs text-[var(--text-muted)]">سابقاً:</span>
              {history.map((h) => (
                <button
                  type="button"
                  key={h}
                  onClick={() => { setQuery(h); setTimeout(() => handleSearch(h), 0); }}
                  className="px-2 py-1 text-xs bg-[var(--card-hover)] text-[var(--foreground)] rounded-full hover:bg-[var(--gold-light)]"
                >
                  {h}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {searching && (
        <div className="text-center py-16">
          <div className="animate-spin w-10 h-10 border-4 border-[var(--primary)] border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-[var(--text-muted)]">جاري البحث...</p>
        </div>
      )}

      {!searching && searched && (
        <div className="mb-4 bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-[var(--foreground)]">
            {results.length > 0 ? (
              <>
                <span className="font-bold text-[var(--primary)]">{results.length}</span> آية
                {filterSurah > 0 && <> في سورة {surahs.find((s) => s.id === filterSurah)?.name}</>}
              </>
            ) : (
              <span className="text-[var(--text-muted)]">لا توجد نتائج لـ &quot;{query}&quot;</span>
            )}
          </div>
          {counts && counts.occurrences > 0 && (
            <div className="text-xs text-[var(--gold-dark)] bg-[var(--gold-light)] px-3 py-1.5 rounded-full font-medium">
              ورد &quot;<span className="font-bold">{query.trim()}</span>&quot; في القرآن {counts.occurrences.toLocaleString("ar-SA")} مرة، في {counts.verses.toLocaleString("ar-SA")} آية
            </div>
          )}
        </div>
      )}

      {!searching && results.length > 0 && (
        <div className="space-y-3">
          {paginatedResults.map((r, i) => {
            const surah = surahs.find((s) => s.id === r.surahId);
            return (
              <div
                key={`${r.surahId}-${r.verseNumber}-${i}`}
                className="bg-[var(--card)] rounded-xl border border-[var(--border)] p-4 hover:border-[var(--gold)] transition-colors"
              >
                <div className="flex justify-between items-start mb-2 flex-wrap gap-2">
                  <div className="text-xs text-[var(--text-muted)]">
                    سورة <span className="font-bold text-[var(--primary)]">{surah?.name}</span>
                    {" "}— آية <span className="font-bold">{r.verseNumber}</span>
                    {" "}• صفحة <span className="font-bold">{r.page || surah?.startPage}</span>
                    {r.juz ? <> • الجزء <span className="font-bold">{r.juz}</span></> : null}
                  </div>
                  <div className="flex items-center gap-1">
                    <Link
                      href={`/page/${r.page || surah?.startPage || 1}`}
                      className="text-xs bg-[var(--primary)] text-white px-3 py-1.5 rounded-lg hover:opacity-90 inline-flex items-center gap-1"
                    >
                      <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M21 5c-1.11-.35-2.33-.5-3.5-.5-1.95 0-4.05.4-5.5 1.5-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 20.45 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5 1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1.05.1.05.15.05.25.05.25 0 .5-.25.5-.5V6c-.6-.45-1.25-.75-2-1z" />
                      </svg>
                      المصحف
                    </Link>
                    <Link
                      href={`/surah/${r.surahId}`}
                      className="text-xs bg-[var(--gold-light)] text-[var(--gold-dark)] px-3 py-1.5 rounded-lg hover:opacity-90 inline-flex items-center gap-1"
                    >
                      <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z" />
                      </svg>
                      تلاوة
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleVerseClick(r)}
                      className="text-xs bg-[var(--card-hover)] text-[var(--foreground)] px-3 py-1.5 rounded-lg hover:bg-[var(--gold-light)] inline-flex items-center gap-1"
                    >
                      تفسير
                    </button>
                  </div>
                </div>
                <p className="quran-text text-xl leading-relaxed text-[var(--foreground)]">{highlightText(r.text, query)}</p>
              </div>
            );
          })}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4 flex-wrap">
              <button
                type="button"
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
                className="px-3 py-1.5 text-sm bg-[var(--card)] border border-[var(--border)] rounded-lg disabled:opacity-30 text-[var(--foreground)]"
              >
                ← السابق
              </button>
              <span className="text-sm text-[var(--text-muted)]">
                صفحة {page} من {totalPages}
              </span>
              <select
                value={page}
                onChange={(e) => setPage(parseInt(e.target.value))}
                className="px-2 py-1.5 text-xs border border-[var(--border)] rounded-lg bg-[var(--card)] text-[var(--foreground)]"
                aria-label="انتقال إلى صفحة من النتائج"
              >
                {pageOptions.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
              <button
                type="button"
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page === totalPages}
                className="px-3 py-1.5 text-sm bg-[var(--card)] border border-[var(--border)] rounded-lg disabled:opacity-30 text-[var(--foreground)]"
              >
                التالي →
              </button>
            </div>
          )}
        </div>
      )}

      {selectedVerse && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-end md:items-center justify-center p-4" onClick={() => setSelectedVerse(null)}>
          <div className="bg-[var(--card)] rounded-2xl w-full max-w-lg max-h-[80vh] overflow-y-auto p-6 shadow-xl border border-[var(--border)]" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-xs text-[var(--text-muted)]">
                  سورة {surahs.find((s) => s.id === selectedVerse.surahId)?.name} - آية {selectedVerse.verseNumber}
                </p>
                <p className="text-xs text-[var(--gold-dark)]">
                  صفحة {selectedVerse.page} • الجزء {selectedVerse.juz}
                </p>
                <p className="quran-text text-2xl mt-2">{selectedVerse.text}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedVerse(null)}
                className="text-[var(--text-muted)] hover:text-[var(--foreground)] w-8 h-8 rounded-full hover:bg-[var(--card-hover)] flex items-center justify-center shrink-0"
                aria-label="إغلاق"
              >
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
                </svg>
              </button>
            </div>
            <div className="flex gap-2 mb-3">
              <Link
                href={`/page/${selectedVerse.page || 1}`}
                className="flex-1 text-center text-xs bg-[var(--primary)] text-white py-2 rounded-lg"
                onClick={() => setSelectedVerse(null)}
              >
                افتح في المصحف
              </Link>
              <Link
                href={`/surah/${selectedVerse.surahId}`}
                className="flex-1 text-center text-xs bg-[var(--gold-light)] text-[var(--gold-dark)] py-2 rounded-lg"
                onClick={() => setSelectedVerse(null)}
              >
                استمع للسورة
              </Link>
            </div>
            <div className="border-t border-[var(--border)] pt-4">
              <h4 className="text-sm font-medium text-[var(--primary)] mb-2">التفسير الميسر:</h4>
              {tafsirLoading ? (
                <div className="animate-pulse space-y-2">
                  <div className="h-4 bg-[var(--card-hover)] rounded w-full" />
                  <div className="h-4 bg-[var(--card-hover)] rounded w-3/4" />
                  <div className="h-4 bg-[var(--card-hover)] rounded w-5/6" />
                </div>
              ) : (
                <p className="text-sm text-[var(--foreground)] leading-relaxed">{tafsir}</p>
              )}
            </div>
            <VerseAudio surahId={selectedVerse.surahId} verseNumber={selectedVerse.verseNumber} />
          </div>
        </div>
      )}
    </div>
  );
}

function PageJump() {
  const [val, setVal] = useState("");
  const go = () => {
    const p = parseInt(val);
    if (p >= 1 && p <= 604) {
      window.location.href = `/page/${p}`;
    }
  };
  return (
    <div className="flex items-center gap-1 bg-[var(--card-hover)] rounded-lg p-1">
      <label htmlFor="pagejump" className="sr-only">انتقال إلى صفحة</label>
      <input
        id="pagejump"
        type="number"
        min={1}
        max={604}
        placeholder="رقم صفحة (1-604)"
        value={val}
        onChange={(e) => setVal(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") go(); }}
        className="w-32 px-2 py-1 text-xs bg-transparent focus:outline-none text-[var(--foreground)] placeholder:text-[var(--text-muted)]"
      />
      <button type="button" onClick={go} className="px-2 py-1 bg-[var(--primary)] text-white rounded text-xs">
        اذهب
      </button>
    </div>
  );
}
