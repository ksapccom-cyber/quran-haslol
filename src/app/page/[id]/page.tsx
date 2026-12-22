"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, useCallback, useRef } from "react";
import { fetchPage, fetchTafsir } from "@/lib/quran-api";
import { surahs } from "@/data/surahs";
import Link from "next/link";
import VerseAudio from "@/components/VerseAudio";
import QuickNav from "@/components/QuickNav";
import { saveReadingPosition } from "@/lib/reading";
import { toggleBookmark, isBookmarked } from "@/lib/bookmarks";
import { markPageRead } from "@/lib/khatma";
import { toggleMemorized, isPageMemorized } from "@/lib/hifz";
import { shareVerse } from "@/lib/shareVerse";
import { useReadingFont } from "@/lib/fontScale";

type PageVerse = { surahId: number; verseNumber: number; text: string; juz: number; page: number };
type ViewMode = "single" | "spread" | "scroll";

const VIEW_KEY = "mushaf_view_mode";

export default function PageView() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const urlPage = parseInt(id);

  const [viewMode, setViewMode] = useState<ViewMode>("single");
  const [page, setPage] = useState(urlPage);
  const { size: fontSize, increase: increaseFont, decrease: decreaseFont, canIncrease, canDecrease } = useReadingFont();
  const [selectedVerse, setSelectedVerse] = useState<PageVerse | null>(null);
  const [tafsir, setTafsir] = useState("");
  const [tafsirLoading, setTafsirLoading] = useState(false);
  const [showTafsir, setShowTafsir] = useState(false);
  const [animDir, setAnimDir] = useState<"next" | "prev" | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem(VIEW_KEY) as ViewMode | null;
    if (saved) setViewMode(saved);
    else if (window.innerWidth < 768) setViewMode("single");
    else setViewMode("spread");
  }, []);

  useEffect(() => {
    setPage(urlPage);
  }, [urlPage]);

  const step = viewMode === "spread" ? 2 : 1;
  const pagesToShow: number[] =
    viewMode === "spread"
      ? page % 2 === 1
        ? [page, Math.min(604, page + 1)]
        : [Math.max(1, page - 1), page]
      : [page];

  useEffect(() => {
    const first = pagesToShow[0];
    const surahOnPage = surahs.find((s) => s.startPage <= first && s.endPage >= first);
    if (surahOnPage) {
      saveReadingPosition({ page: first, surahId: surahOnPage.id, verseNumber: 1, surahName: surahOnPage.name });
    }
    const timer = setTimeout(() => {
      pagesToShow.forEach((p) => markPageRead(p));
    }, 5000);
    return () => clearTimeout(timer);
  }, [page]); // eslint-disable-line react-hooks/exhaustive-deps

  const setMode = (m: ViewMode) => {
    setViewMode(m);
    try { localStorage.setItem(VIEW_KEY, m); } catch { /* silent */ }
  };

  const navigate = useCallback((dir: "next" | "prev") => {
    if (animDir) return;
    const delta = dir === "next" ? step : -step;
    const next = Math.max(1, Math.min(604, page + delta));
    if (next === page) return;
    setAnimDir(dir);
    setTimeout(() => {
      setPage(next);
      router.replace(`/page/${next}`, { scroll: false });
      setAnimDir(null);
    }, 220);
  }, [page, animDir, router, step]);

  useEffect(() => {
    if (viewMode === "scroll") return;
    const handleKey = (e: KeyboardEvent) => {
      if (showTafsir) return;
      if (e.key === "ArrowRight") navigate("next");
      if (e.key === "ArrowLeft") navigate("prev");
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [navigate, showTafsir, viewMode]);

  useEffect(() => {
    if (!containerRef.current || showTafsir || viewMode === "scroll") return;
    const el = containerRef.current;
    let startX = 0;
    let startY = 0;
    const onTouchStart = (e: TouchEvent) => {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    };
    const onTouchEnd = (e: TouchEvent) => {
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
        navigate(dx > 0 ? "next" : "prev");
      }
    };
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchend", onTouchEnd);
    };
  }, [navigate, showTafsir, viewMode]);

  const handleVerseClick = useCallback(async (verse: PageVerse) => {
    setSelectedVerse(verse);
    setShowTafsir(true);
    setTafsirLoading(true);
    setTafsir("");
    try {
      const text = await fetchTafsir(verse.surahId, verse.verseNumber);
      setTafsir(text || "لم يتم العثور على تفسير لهذه الآية");
    } catch {
      setTafsir("تعذر تحميل التفسير. تحقق من الاتصال بالإنترنت.");
    }
    setTafsirLoading(false);
  }, []);

  if (urlPage < 1 || urlPage > 604) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <p className="text-[var(--text-muted)]">رقم الصفحة غير صحيح (1-604)</p>
        <Link href="/" className="text-[var(--primary)] underline mt-4 inline-block">العودة للرئيسية</Link>
      </div>
    );
  }

  const prevPage = Math.max(1, page - step);
  const nextPage = Math.min(604, page + step);
  const currentSurah = surahs.find((s) => s.startPage <= page && s.endPage >= page);

  return (
    <div className="max-w-5xl mx-auto px-2 md:px-4 py-4">
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <Link href="/" className="text-xs text-[var(--text-muted)] hover:text-[var(--primary)]">← الرئيسية</Link>
          <span className="text-xs text-[var(--border)]">|</span>
          <span className="text-xs text-[var(--gold)] font-medium">
            صفحة {pagesToShow.join(viewMode === "spread" ? "-" : "")}
          </span>
          <label htmlFor="surahPicker" className="sr-only">اختر سورة</label>
          <select
            id="surahPicker"
            value={currentSurah?.id || 1}
            onChange={(e) => {
              const surah = surahs.find((s) => s.id === parseInt(e.target.value));
              if (surah) router.push(`/page/${surah.startPage}`);
            }}
            className="text-xs bg-[var(--card)] border border-[var(--border)] rounded-lg px-2 py-1.5 text-[var(--foreground)] hover:bg-[var(--card-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)] max-w-[180px]"
          >
            {surahs.map((s) => (
              <option key={s.id} value={s.id}>
                {s.id}. {s.name}
              </option>
            ))}
          </select>
          <QuickNav currentPage={page} onNavigate={(p) => router.push(`/page/${p}`)} />
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setShowSettings(!showSettings)} className="px-3 py-1.5 rounded-lg bg-[var(--card-hover)] text-xs text-[var(--foreground)] hover:opacity-80 inline-flex items-center gap-1">
            <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 00.12-.61l-1.92-3.32a.488.488 0 00-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 00-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 00-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z" />
            </svg>
            عرض
          </button>
          <button type="button" onClick={decreaseFont} disabled={!canDecrease} className="w-7 h-7 rounded-lg bg-[var(--card-hover)] flex items-center justify-center text-xs text-[var(--foreground)] hover:opacity-80 disabled:opacity-30" aria-label="تصغير الخط">أ-</button>
          <span className="text-xs text-[var(--text-muted)] w-6 text-center">{fontSize}</span>
          <button type="button" onClick={increaseFont} disabled={!canIncrease} className="w-7 h-7 rounded-lg bg-[var(--card-hover)] flex items-center justify-center text-base text-[var(--foreground)] hover:opacity-80 disabled:opacity-30" aria-label="تكبير الخط">أ+</button>
        </div>
      </div>

      {showSettings && (
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-3 mb-3">
          <p className="text-xs text-[var(--text-muted)] mb-2">نمط العرض:</p>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setMode("single")}
              className={`p-3 rounded-lg text-xs font-medium transition-all flex flex-col items-center gap-1 ${
                viewMode === "single" ? "bg-[var(--primary)] text-white" : "bg-[var(--card-hover)] text-[var(--foreground)]"
              }`}
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14z" />
              </svg>
              صفحة واحدة
              <span className="text-[10px] opacity-70">قلب يمين/يسار</span>
            </button>
            <button
              type="button"
              onClick={() => setMode("spread")}
              disabled={isMobile}
              className={`p-3 rounded-lg text-xs font-medium transition-all flex flex-col items-center gap-1 ${
                viewMode === "spread" ? "bg-[var(--primary)] text-white" : "bg-[var(--card-hover)] text-[var(--foreground)]"
              } ${isMobile ? "opacity-40 cursor-not-allowed" : ""}`}
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M21 5c-1.11-.35-2.33-.5-3.5-.5-1.95 0-4.05.4-5.5 1.5-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 20.45 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5 1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1.05.1.05.15.05.25.05.25 0 .5-.25.5-.5V6c-.6-.45-1.25-.75-2-1z" />
              </svg>
              صفحتان
              <span className="text-[10px] opacity-70">{isMobile ? "غير متاح على الجوال" : "كالمصحف"}</span>
            </button>
            <button
              type="button"
              onClick={() => setMode("scroll")}
              className={`p-3 rounded-lg text-xs font-medium transition-all flex flex-col items-center gap-1 ${
                viewMode === "scroll" ? "bg-[var(--primary)] text-white" : "bg-[var(--card-hover)] text-[var(--foreground)]"
              }`}
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z" />
              </svg>
              تمرير
              <span className="text-[10px] opacity-70">سحب للأعلى</span>
            </button>
          </div>
        </div>
      )}

      {viewMode === "scroll" ? (
        <ScrollMushaf
          startPage={page}
          fontSize={fontSize}
          onVerseClick={handleVerseClick}
          onPageChange={(p) => {
            const surahOnPage = surahs.find((s) => s.startPage <= p && s.endPage >= p);
            if (surahOnPage) {
              saveReadingPosition({ page: p, surahId: surahOnPage.id, verseNumber: 1, surahName: surahOnPage.name });
            }
            markPageRead(p);
          }}
        />
      ) : (
        <>
          <div
            ref={containerRef}
            className={`relative flex gap-0 rounded-xl overflow-hidden select-none touch-pan-y ${animDir ? "pointer-events-none" : ""}`}
            style={{ minHeight: "70vh" }}
          >
            <div
              key={pagesToShow.join("-")}
              className={`flex-1 flex ${animDir === "next" ? "animate-pageOutRight" : animDir === "prev" ? "animate-pageOutLeft" : "animate-pageIn"}`}
            >
              {pagesToShow.map((p, idx) => (
                <div
                  key={p}
                  className={`flex-1 bg-[var(--card)] p-4 md:p-6 flex flex-col ${idx === 0 && pagesToShow.length > 1 ? "border-l border-[var(--border)]" : ""}`}
                >
                  <PageContent pageNum={p} fontSize={fontSize} onVerseClick={handleVerseClick} />
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-between items-center mt-4">
            <button
              type="button"
              onClick={() => navigate("next")}
              disabled={page >= 604 || pagesToShow[pagesToShow.length - 1] >= 604}
              className="px-4 py-2 bg-[var(--primary)] text-white rounded-lg text-sm hover:bg-[var(--primary-light)] disabled:opacity-30"
            >
              ← الصفحة {nextPage}
            </button>
            <div className="text-center">
              <div className="text-xs text-[var(--text-muted)]">{pagesToShow.join(" - ")}</div>
              <div className="text-xs text-[var(--gold-dark)]">/ 604</div>
            </div>
            <button
              type="button"
              onClick={() => navigate("prev")}
              disabled={page <= 1}
              className="px-4 py-2 border border-[var(--border)] rounded-lg text-sm hover:bg-[var(--card-hover)] text-[var(--foreground)] disabled:opacity-30"
            >
              الصفحة {prevPage} →
            </button>
          </div>
        </>
      )}

      {showTafsir && selectedVerse && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-end md:items-center justify-center p-4" onClick={() => setShowTafsir(false)}>
          <div className="bg-[var(--card)] rounded-2xl w-full max-w-lg max-h-[80vh] overflow-y-auto p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-xs text-[var(--text-muted)]">
                  سورة {surahs.find((s) => s.id === selectedVerse.surahId)?.name} - آية {selectedVerse.verseNumber}
                </p>
                <p className="text-xs text-[var(--gold-dark)]">
                  صفحة {selectedVerse.page} - الجزء {selectedVerse.juz}
                </p>
                <p className="quran-text text-xl mt-2">{selectedVerse.text}</p>
              </div>
              <button type="button" onClick={() => setShowTafsir(false)} className="text-[var(--text-muted)] hover:text-[var(--foreground)] w-8 h-8 rounded-full flex items-center justify-center hover:bg-[var(--card-hover)]" aria-label="إغلاق">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
                </svg>
              </button>
            </div>
            <BookmarkButton verse={selectedVerse} />
            <div className="grid grid-cols-2 gap-2 mt-2">
              <MemorizeButton verse={selectedVerse} />
              <ShareButton verse={selectedVerse} />
            </div>
            <div className="border-t border-[var(--border)] pt-4 mt-3">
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

function MemorizeButton({ verse }: { verse: PageVerse }) {
  const [marked, setMarked] = useState(false);

  useEffect(() => {
    setMarked(isPageMemorized(verse.page));
  }, [verse.page]);

  const handleClick = () => {
    const surah = surahs.find((s) => s.id === verse.surahId);
    const next = toggleMemorized(verse.page, verse.surahId, surah?.name || "");
    setMarked(next);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`py-2 rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-1.5 ${
        marked
          ? "bg-[var(--success)] text-white hover:opacity-90"
          : "bg-[var(--card-hover)] text-[var(--foreground)] hover:bg-[var(--gold-light)]"
      }`}
    >
      <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
      </svg>
      {marked ? "حفظت الصفحة" : "علّم كمحفوظة"}
    </button>
  );
}

function ShareButton({ verse }: { verse: PageVerse }) {
  const [loading, setLoading] = useState(false);
  const handleShare = async () => {
    setLoading(true);
    const surah = surahs.find((s) => s.id === verse.surahId);
    try {
      await shareVerse({
        text: verse.text,
        surahName: surah?.name || "",
        verseNumber: verse.verseNumber,
      });
    } catch { /* silent */ }
    setLoading(false);
  };
  return (
    <button
      type="button"
      onClick={handleShare}
      disabled={loading}
      className="py-2 rounded-lg text-xs font-medium bg-[var(--card-hover)] text-[var(--foreground)] hover:bg-[var(--gold-light)] flex items-center justify-center gap-1.5 disabled:opacity-50"
    >
      <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92-1.31-2.92-2.92-2.92z" />
      </svg>
      {loading ? "جاري..." : "شارك كصورة"}
    </button>
  );
}

function BookmarkButton({ verse }: { verse: PageVerse }) {
  const [marked, setMarked] = useState(false);

  useEffect(() => {
    setMarked(isBookmarked(verse.surahId, verse.verseNumber));
  }, [verse.surahId, verse.verseNumber]);

  const handleClick = () => {
    const surah = surahs.find((s) => s.id === verse.surahId);
    toggleBookmark({
      surahId: verse.surahId,
      verseNumber: verse.verseNumber,
      page: verse.page,
      text: verse.text,
      surahName: surah?.name || "",
    });
    setMarked(!marked);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`w-full mt-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
        marked
          ? "bg-[var(--gold)] text-white hover:bg-[var(--gold-dark)]"
          : "bg-[var(--gold-light)] text-[var(--gold-dark)] hover:bg-[var(--gold)] hover:text-white"
      }`}
    >
      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
        <path d="M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2z" />
      </svg>
      {marked ? "إزالة من العلامات" : "إضافة علامة حفظ"}
    </button>
  );
}

function ScrollMushaf({
  startPage,
  fontSize,
  onVerseClick,
  onPageChange,
}: {
  startPage: number;
  fontSize: number;
  onVerseClick: (v: PageVerse) => void;
  onPageChange: (p: number) => void;
}) {
  const PRELOAD = 3;
  const buildInitial = (start: number): number[] => {
    const arr: number[] = [];
    for (let i = 0; i < PRELOAD && start + i <= 604; i++) {
      arr.push(start + i);
    }
    return arr;
  };
  const [loadedPages, setLoadedPages] = useState<number[]>(() => buildInitial(startPage));
  const pageRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const onPageChangeRef = useRef(onPageChange);
  const lastExternalStartRef = useRef(startPage);

  useEffect(() => { onPageChangeRef.current = onPageChange; }, [onPageChange]);

  useEffect(() => {
    if (startPage === lastExternalStartRef.current) return;
    if (loadedPages.includes(startPage)) {
      lastExternalStartRef.current = startPage;
      return;
    }
    lastExternalStartRef.current = startPage;
    setLoadedPages(buildInitial(startPage));
    requestAnimationFrame(() => {
      pageRefs.current.get(startPage)?.scrollIntoView({ block: "start" });
    });
  }, [startPage]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadMoreForward = () => {
    setLoadedPages((prev) => {
      const last = prev[prev.length - 1];
      if (last >= 604) return prev;
      const add: number[] = [];
      for (let i = 1; i <= 2 && last + i <= 604; i++) add.push(last + i);
      return [...prev, ...add];
    });
  };

  const loadMoreBackward = () => {
    const container = document.scrollingElement || document.documentElement;
    const beforeHeight = container.scrollHeight;
    const beforeScroll = container.scrollTop;
    setLoadedPages((prev) => {
      const first = prev[0];
      if (first <= 1) return prev;
      const add: number[] = [];
      for (let i = 2; i >= 1 && first - i >= 1; i--) add.push(first - i);
      return [...add, ...prev];
    });
    requestAnimationFrame(() => {
      const afterHeight = container.scrollHeight;
      container.scrollTop = beforeScroll + (afterHeight - beforeHeight);
    });
  };

  useEffect(() => {
    let timer: number | null = null;
    let pendingPage: number | null = null;

    const flush = () => {
      if (pendingPage !== null) {
        lastExternalStartRef.current = pendingPage;
        onPageChangeRef.current(pendingPage);
        pendingPage = null;
      }
      timer = null;
    };

    const observer = new IntersectionObserver(
      (entries) => {
        let best: IntersectionObserverEntry | null = null;
        for (const e of entries) {
          if (e.isIntersecting && (!best || e.intersectionRatio > best.intersectionRatio)) {
            best = e;
          }
        }
        if (best) {
          const p = parseInt(best.target.getAttribute("data-page") || "0");
          if (p > 0) {
            pendingPage = p;
            if (timer === null) {
              timer = window.setTimeout(flush, 800);
            }
          }
        }
      },
      { threshold: [0.6] }
    );
    pageRefs.current.forEach((el) => observer.observe(el));
    return () => {
      observer.disconnect();
      if (timer !== null) window.clearTimeout(timer);
    };
  }, [loadedPages]);

  const firstLoaded = loadedPages[0];
  const lastLoaded = loadedPages[loadedPages.length - 1];
  const canLoadMore = lastLoaded < 604;
  const canLoadPrev = firstLoaded > 1;

  return (
    <div className="space-y-3">
      {canLoadPrev && (
        <div className="py-3 flex items-center justify-center">
          <button
            type="button"
            onClick={loadMoreBackward}
            className="px-5 py-2 bg-[var(--card)] border border-[var(--border)] text-[var(--foreground)] rounded-xl text-sm font-medium hover:bg-[var(--card-hover)] inline-flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M7.41 15.41L12 10.83l4.59 4.58L18 14l-6-6-6 6 1.41 1.41z" />
            </svg>
            تحميل الصفحة {firstLoaded - 1}
          </button>
        </div>
      )}
      {loadedPages.map((p) => (
        <div
          key={p}
          data-page={p}
          ref={(el) => {
            if (el) pageRefs.current.set(p, el);
            else pageRefs.current.delete(p);
          }}
          className="bg-[var(--card)] rounded-xl border border-[var(--border)] p-4 md:p-6 shadow-sm"
        >
          <PageContent pageNum={p} fontSize={fontSize} onVerseClick={onVerseClick} />
        </div>
      ))}
      <div className="py-6 flex items-center justify-center">
        {canLoadMore ? (
          <button
            type="button"
            onClick={loadMoreForward}
            className="px-6 py-3 bg-[var(--primary)] text-white rounded-xl text-sm font-medium hover:bg-[var(--primary-light)] inline-flex items-center gap-2 shadow-md"
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z" />
            </svg>
            تحميل صفحات أخرى
          </button>
        ) : (
          <span className="text-xs text-[var(--text-muted)]">نهاية المصحف</span>
        )}
      </div>
    </div>
  );
}

function PageContent({ pageNum, fontSize, onVerseClick, onReady }: {
  pageNum: number;
  fontSize: number;
  onVerseClick: (v: PageVerse) => void;
  onReady?: () => void;
}) {
  const [verses, setVerses] = useState<PageVerse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetchPage(pageNum)
      .then((d) => {
        setVerses(d as PageVerse[]);
        setLoading(false);
        if (onReady) requestAnimationFrame(() => onReady());
      })
      .catch(() => {
        setLoading(false);
        if (onReady) onReady();
      });
  }, [pageNum]); // eslint-disable-line react-hooks/exhaustive-deps

  const surahHeaders = new Set<number>();
  const surahChanges: { index: number; surahId: number }[] = [];
  const juzMarkers: { index: number; juz: number }[] = [];
  let lastJuz = 0;
  for (let i = 0; i < verses.length; i++) {
    if (!surahHeaders.has(verses[i].surahId)) {
      surahHeaders.add(verses[i].surahId);
      surahChanges.push({ index: i, surahId: verses[i].surahId });
    }
    if (verses[i].juz && verses[i].juz !== lastJuz) {
      if (lastJuz !== 0) {
        juzMarkers.push({ index: i, juz: verses[i].juz });
      }
      lastJuz = verses[i].juz;
    }
  }

  const currentJuz = verses[0]?.juz || 0;

  return (
    <>
      <div className="text-center mb-3 pb-2 border-b border-[var(--gold-light)] flex items-center justify-between">
        <span className="text-[10px] font-arabic text-[var(--gold-dark)] bg-[var(--gold-light)] px-2 py-0.5 rounded-full">
          الجزء {currentJuz}
        </span>
        <span className="text-xs font-arabic text-[var(--gold-dark)]">﴿ صفحة {pageNum} ﴾</span>
        {verses[0] && (
          <Link
            href={`/surah/${verses[0].surahId}`}
            className="text-[10px] font-arabic text-[var(--primary)] hover:underline bg-[var(--card-hover)] px-2 py-0.5 rounded-full"
          >
            {surahs.find((s) => s.id === verses[0].surahId)?.name}
          </Link>
        )}
      </div>
      <div className="flex-1">
        {loading ? (
          <div className="animate-pulse space-y-2">
            {[...Array(10)].map((_, i) => (
              <div key={i} className="h-5 bg-[var(--card-hover)] rounded mushaf-skel" data-w={i} />
            ))}
          </div>
        ) : (
          <div className="quran-text leading-[2.3] text-justify mushaf-body" data-font-size={fontSize} style={{ fontSize: `${fontSize}px` }}>
            {verses.map((v, i) => {
              const surahChange = surahChanges.find((sc) => sc.index === i);
              const juzMarker = juzMarkers.find((j) => j.index === i);
              return (
                <span key={i}>
                  {surahChange && i > 0 && (
                    <div className="text-center my-3 py-2 border-t border-b border-[var(--gold-light)]">
                      <span className="text-xs font-bold text-[var(--gold-dark)]">
                        ﴿ {surahs.find((s) => s.id === surahChange.surahId)?.name} ﴾
                      </span>
                    </div>
                  )}
                  {juzMarker && (
                    <span
                      className="inline-block mx-1 px-1.5 py-0.5 text-[0.45em] bg-[var(--primary)] text-white rounded-full align-middle font-bold"
                      title={`الجزء ${juzMarker.juz}`}
                    >
                      الجزء {juzMarker.juz}
                    </span>
                  )}
                  <span
                    data-verse={`${v.surahId}-${v.verseNumber}`}
                    onClick={(e) => { e.stopPropagation(); onVerseClick(v); }}
                    className="cursor-pointer hover:bg-[var(--gold-light)] rounded transition-colors"
                    title={`آية ${v.verseNumber} • صفحة ${v.page} • جزء ${v.juz}`}
                  >
                    {v.text}
                    <span className="ayah-number-inline">
                      {v.verseNumber}
                    </span>
                  </span>
                  {" "}
                </span>
              );
            })}
          </div>
        )}
      </div>
      <style jsx>{`
        .mushaf-body { font-size: ${fontSize}px; direction: rtl; }
        .ayah-number-inline {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 1.9em;
          height: 1.9em;
          margin: 0 0.2em;
          border-radius: 9999px;
          border: 1px solid var(--gold-dark);
          color: var(--gold-dark);
          background: var(--gold-light);
          font-size: 0.55em;
          font-weight: bold;
          vertical-align: middle;
        }
      `}</style>
    </>
  );
}
