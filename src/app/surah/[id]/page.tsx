"use client";

import { useParams } from "next/navigation";
import { surahs } from "@/data/surahs";
import { fetchSurah } from "@/lib/quran-api";
import { useEffect, useState, useMemo } from "react";
import RecitationPlayer from "@/components/RecitationPlayer";
import Link from "next/link";
import { saveReadingPosition } from "@/lib/reading";


type VerseData = { number: number; text: string; page: number; juz: number };

function RecitationContent({ surahId }: { surahId: number }) {
  const surah = surahs.find((s) => s.id === surahId);
  const [verses, setVerses] = useState<VerseData[] | null>(null);
  const [error, setError] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!surah) return;
    setVerses(null);
    setError(false);
    fetchSurah(surahId)
      .then((data) => setVerses(data.verses))
      .catch(() => setError(true));
    saveReadingPosition({ page: surah.startPage, surahId, verseNumber: 1, surahName: surah.name });
  }, [surahId]); // eslint-disable-line react-hooks/exhaustive-deps

  const filteredSurahs = useMemo(() => {
    if (!search.trim()) return surahs;
    const q = search.trim().toLowerCase();
    return surahs.filter(
      (s) => s.name.includes(search.trim()) || s.transliteration.toLowerCase().includes(q)
    );
  }, [search]);

  const loading = verses === null;

  if (!surah) return null;

  const prevSurah = surahId > 1 ? surahs.find((s) => s.id === surahId - 1) : null;
  const nextSurah = surahId < 114 ? surahs.find((s) => s.id === surahId + 1) : null;

  return (
    <>
      <div className="text-center mb-6 fade-in">
        <div className="inline-flex items-center gap-2 bg-[var(--gold-light)] text-[var(--gold-dark)] px-4 py-1 rounded-full text-xs font-medium mb-3">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 3v18M3 12h18" strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} stroke="currentColor" fill="none" />
            <path d="M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z" />
          </svg>
          التلاوة الصوتية
        </div>
        <h1 className="text-3xl font-bold text-[var(--primary-dark)]">{surah.name}</h1>
        <p className="text-[var(--text-muted)] text-sm mt-1">
          {surah.transliteration} • {surah.type} • {surah.totalVerses} آية
        </p>
      </div>

      <div className="mb-4 flex items-center justify-between gap-2 flex-wrap">
        <button
          onClick={() => setSearchOpen(!searchOpen)}
          className="px-4 py-2 bg-[var(--card)] border border-[var(--border)] rounded-lg text-sm hover:bg-[var(--card-hover)] flex items-center gap-2 text-[var(--foreground)]"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" />
          </svg>
          اختر سورة
        </button>
        <div className="flex items-center gap-2">
          {prevSurah && (
            <Link href={`/surah/${prevSurah.id}`} className="text-xs text-[var(--text-muted)] hover:text-[var(--primary)] px-3 py-2 rounded-lg hover:bg-[var(--card-hover)]">
              ← {prevSurah.name}
            </Link>
          )}
          {nextSurah && (
            <Link href={`/surah/${nextSurah.id}`} className="text-xs text-[var(--text-muted)] hover:text-[var(--primary)] px-3 py-2 rounded-lg hover:bg-[var(--card-hover)]">
              {nextSurah.name} →
            </Link>
          )}
        </div>
      </div>

      {searchOpen && (
        <div className="mb-4 bg-[var(--card)] border border-[var(--border)] rounded-xl p-3 max-h-72 overflow-y-auto">
          <input
            type="text"
            placeholder="ابحث عن سورة..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full px-3 py-2 mb-2 rounded-lg border border-[var(--border)] bg-[var(--card)] text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
            autoFocus
          />
          <div className="grid grid-cols-2 md:grid-cols-3 gap-1">
            {filteredSurahs.map((s) => (
              <Link
                key={s.id}
                href={`/surah/${s.id}`}
                onClick={() => setSearchOpen(false)}
                className={`px-3 py-2 rounded-lg text-sm text-right flex items-center gap-2 transition-colors ${
                  s.id === surahId
                    ? "bg-[var(--primary)] text-white"
                    : "hover:bg-[var(--gold-light)] text-[var(--foreground)]"
                }`}
              >
                <span className={`shrink-0 w-6 h-6 rounded-full text-[10px] flex items-center justify-center ${
                  s.id === surahId ? "bg-white text-[var(--primary)]" : "bg-[var(--gold-light)] text-[var(--gold-dark)]"
                }`}>{s.id}</span>
                <span className="truncate">{s.name}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {loading && (
        <div className="text-center py-20">
          <div className="animate-spin w-10 h-10 border-4 border-[var(--primary)] border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-[var(--text-muted)]">جاري تحميل التلاوة...</p>
        </div>
      )}

      {error && (
        <div className="text-center py-20">
          <p className="text-[var(--danger)] mb-4">تعذر تحميل السورة. تحقق من الاتصال بالإنترنت.</p>
          <button
            onClick={() => { setError(false); fetchSurah(surahId).then(d => setVerses(d.verses)).catch(() => setError(true)); }}
            className="px-4 py-2 bg-[var(--primary)] text-white rounded-lg text-sm"
          >
            إعادة المحاولة
          </button>
        </div>
      )}

      {!loading && !error && verses && (
        <div className="fade-in">
          <RecitationPlayer surahId={surahId} surahName={surah.name} verses={verses} />
        </div>
      )}
    </>
  );
}

export default function SurahPage() {
  const { id } = useParams<{ id: string }>();
  const surahId = parseInt(id);

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      <RecitationContent key={surahId} surahId={surahId} />
    </div>
  );
}
