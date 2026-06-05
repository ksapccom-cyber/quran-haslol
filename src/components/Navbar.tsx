"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { useTheme } from "@/lib/theme";
import { useFontScale } from "@/lib/fontScale";
import { getReadingPosition, ReadingPosition } from "@/lib/reading";

function FontSizeControl() {
  const { increase, decrease, reset, canIncrease, canDecrease } = useFontScale();
  return (
    <div className="flex items-center gap-0.5 bg-[var(--card-hover)] rounded-lg p-0.5" title="حجم الخط">
      <button
        type="button"
        onClick={decrease}
        disabled={!canDecrease}
        className="w-7 h-7 rounded-md flex items-center justify-center text-xs font-bold text-[var(--foreground)] hover:bg-[var(--card)] disabled:opacity-30"
        aria-label="تصغير الخط"
      >
        أ−
      </button>
      <button
        type="button"
        onClick={reset}
        className="px-1.5 h-7 rounded-md flex items-center justify-center text-[10px] text-[var(--text-muted)] hover:bg-[var(--card)]"
        aria-label="إعادة حجم الخط"
        title="إعادة الحجم الافتراضي"
      >
        <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
          <path d="M17.65 6.35A7.958 7.958 0 0012 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0112 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z" />
        </svg>
      </button>
      <button
        type="button"
        onClick={increase}
        disabled={!canIncrease}
        className="w-7 h-7 rounded-md flex items-center justify-center text-base font-bold text-[var(--foreground)] hover:bg-[var(--card)] disabled:opacity-30"
        aria-label="تكبير الخط"
      >
        أ+
      </button>
    </div>
  );
}

const navItems = [
  { href: "/", label: "الرئيسية" },
  { href: "/surah/1", label: "التلاوة الصوتية" },
  { href: "/page/1", label: "المصحف" },
  { href: "/khatma", label: "ختماتي" },
  { href: "/hifz", label: "حفظي" },
  { href: "/prayer", label: "مواقيت الصلاة" },
  { href: "/qibla", label: "القبلة" },
  { href: "/daily", label: "السور الدائمة" },
  { href: "/athkar", label: "الأذكار" },
  { href: "/tafsir", label: "التفسير" },
  { href: "/search", label: "البحث" },
  { href: "/bookmarks", label: "علاماتي" },
  { href: "/tests", label: "الاختبارات" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { theme, toggle } = useTheme();
  const [lastRead, setLastRead] = useState<ReadingPosition | null>(null);

  useEffect(() => {
    setLastRead(getReadingPosition());
    const handler = () => setLastRead(getReadingPosition());
    window.addEventListener("storage", handler);
    window.addEventListener("focus", handler);
    return () => {
      window.removeEventListener("storage", handler);
      window.removeEventListener("focus", handler);
    };
  }, []);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  const formatTime = (ts: number) => {
    const diff = Date.now() - ts;
    if (diff < 60000) return "الآن";
    if (diff < 3600000) return `منذ ${Math.floor(diff / 60000)} د`;
    if (diff < 86400000) return `منذ ${Math.floor(diff / 3600000)} س`;
    return `منذ ${Math.floor(diff / 86400000)} ي`;
  };

  return (
    <nav className="sticky top-0 z-50 backdrop-blur border-b border-[var(--border)] no-print" style={{ background: "var(--navbar-bg)" }}>
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <img src="/quran123.png" alt="القرآن الكريم" className="w-10 h-10 rounded-lg object-cover" />
          <span className="hidden sm:inline text-[var(--primary)] font-bold text-lg">القرآن الكريم</span>
        </Link>

        <div className="hidden md:flex items-center gap-1 overflow-x-auto">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                isActive(item.href)
                  ? "bg-[var(--primary)] text-white"
                  : "text-[var(--foreground)] hover:bg-[var(--gold-light)] hover:text-[var(--primary-dark)]"
              }`}
            >
              {item.label}
            </Link>
          ))}
            {lastRead && (
              <Link
                href={`/page/${lastRead.page}`}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium bg-[var(--gold-light)] text-[var(--primary-dark)] hover:opacity-90 transition-colors whitespace-nowrap"
                title={`آخر قراءة: ${lastRead.surahName} - صفحة ${lastRead.page} (${formatTime(lastRead.timestamp)})`}
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M10 1L4 6v2h2v4h4V8h2l6-5-4-4-4 2V1zm4 10l-6 5 4 4 4-2v1l6-5-4-4-4 2v-1z"/></svg>
                متابعة القراءة
              </Link>
            )}
            <div className="mr-2"><FontSizeControl /></div>
            <button
            onClick={toggle}
            className="p-2 rounded-lg hover:bg-[var(--card-hover)] transition-colors"
            aria-label="الوضع الداكن"
          >
            {theme === "dark" ? (
              <svg className="w-5 h-5 text-yellow-400" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 3a9 9 0 109 9c0-.46-.04-.92-.1-1.36a5.389 5.389 0 01-4.4 2.26 5.403 5.403 0 01-3.14-9.8c-.44-.06-.9-.1-1.36-.1z"/>
              </svg>
            ) : (
              <svg className="w-5 h-5 text-amber-500" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 7a5 5 0 100 10 5 5 0 000-10zM12 3v2m0 14v2m-6.364-2.636l-1.414 1.414M19.07 4.93l-1.414 1.414M4.93 4.93l1.414 1.414m12.728 12.728l-1.414-1.414M21 12h-2m-14 0H3"/>
              </svg>
            )}
          </button>
        </div>

        <div className="flex items-center gap-1 md:hidden">
          <FontSizeControl />
          <button
            onClick={toggle}
            className="p-2 rounded-lg hover:bg-[var(--card-hover)] transition-colors"
            aria-label="الوضع الداكن"
          >
            {theme === "dark" ? (
              <svg className="w-5 h-5 text-yellow-400" fill="currentColor" viewBox="0 0 24 24"><path d="M12 3a9 9 0 109 9c0-.46-.04-.92-.1-1.36a5.389 5.389 0 01-4.4 2.26 5.403 5.403 0 01-3.14-9.8c-.44-.06-.9-.1-1.36-.1z"/></svg>
            ) : (
              <svg className="w-5 h-5 text-amber-500" fill="currentColor" viewBox="0 0 24 24"><path d="M12 7a5 5 0 100 10 5 5 0 000-10zM12 3v2m0 14v2m-6.364-2.636l-1.414 1.414M19.07 4.93l-1.414 1.414M4.93 4.93l1.414 1.414m12.728 12.728l-1.414-1.414M21 12h-2m-14 0H3"/></svg>
            )}
          </button>
          <button
            className="p-2 rounded-lg hover:bg-[var(--card-hover)]"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="القائمة"
          >
            <svg className="w-6 h-6 text-[var(--foreground)]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {mobileOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-b border-[var(--border)] px-4 py-2 space-y-1" style={{ background: "var(--navbar-bg)" }}>
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`block px-4 py-3 rounded-lg text-sm font-medium ${
                isActive(item.href)
                  ? "bg-[var(--primary)] text-white"
                  : "text-[var(--foreground)] hover:bg-[var(--gold-light)]"
              }`}
            >
              {item.label}
            </Link>
          ))}
          {lastRead && (
            <Link
              href={`/page/${lastRead.page}`}
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium bg-[var(--gold-light)] text-[var(--primary-dark)]"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M10 1L4 6v2h2v4h4V8h2l6-5-4-4-4 2V1zm4 10l-6 5 4 4 4-2v1l6-5-4-4-4 2v-1z"/></svg>
              متابعة القراءة ({lastRead.surahName} - {lastRead.page})
            </Link>
          )}
        </div>
      )}
    </nav>
  );
}
