"use client";

import { useParams } from "next/navigation";
import { juzs, surahs } from "@/data/surahs";
import { fetchJuz } from "@/lib/quran-api";
import { useEffect, useState } from "react";
import QuranText from "@/components/QuranText";
import Link from "next/link";
import { useReadingFont } from "@/lib/fontScale";

function JuzContent({ juzId }: { juzId: number }) {
  const juz = juzs.find((j) => j.id === juzId);
  const [verses, setVerses] = useState<{ surahId: number; verseNumber: number; text: string; page: number }[] | null>(null);
  const [error, setError] = useState(false);
  const { size: fontSize, increase: increaseFont, decrease: decreaseFont, canIncrease, canDecrease } = useReadingFont();

  useEffect(() => {
    if (!juz) return;
    fetchJuz(juzId)
      .then((data) => setVerses(data))
      .catch(() => setError(true));
  }, [juzId]); // eslint-disable-line react-hooks/exhaustive-deps

  const loading = verses === null;

  if (!juz) return null;

  const groups: { surahId: number; verses: { number: number; text: string; page: number; juz: number }[] }[] = [];
  if (verses) {
    let currentSurah = 0;
    let currentGroup: { number: number; text: string; page: number; juz: number }[] = [];
    for (const v of verses) {
      if (v.surahId !== currentSurah && currentGroup.length > 0) {
        groups.push({ surahId: currentSurah, verses: currentGroup });
        currentGroup = [];
      }
      currentSurah = v.surahId;
      currentGroup.push({ number: v.verseNumber, text: v.text, page: v.page, juz: juzId });
    }
    if (currentGroup.length > 0) {
      groups.push({ surahId: currentSurah, verses: currentGroup });
    }
  }

  return (
    <>
      <div className="text-center mb-6 fade-in">
        <h1 className="text-3xl font-bold text-[var(--primary-dark)]">{juz.name}</h1>
        <p className="text-[var(--text-muted)] text-sm mt-1">
          من سورة {surahs.find((s) => s.id === juz.surah)?.name} إلى سورة {surahs.find((s) => s.id === juz.surahEnd)?.name}
        </p>
        <Link href="/" className="text-xs text-[var(--primary)] underline mt-2 inline-block">العودة للأجزاء</Link>
      </div>

      <div className="mb-4 flex items-center gap-2 bg-[var(--card)] rounded-xl border border-[var(--border)] p-3 justify-center">
        <button type="button" onClick={decreaseFont} disabled={!canDecrease} className="w-8 h-8 rounded-lg bg-[var(--card-hover)] flex items-center justify-center text-sm text-[var(--foreground)] hover:opacity-80 disabled:opacity-30" aria-label="تصغير الخط">أ-</button>
        <span className="text-xs text-[var(--text-muted)] w-8 text-center">{fontSize}</span>
        <button type="button" onClick={increaseFont} disabled={!canIncrease} className="w-8 h-8 rounded-lg bg-[var(--card-hover)] flex items-center justify-center text-base text-[var(--foreground)] hover:opacity-80 disabled:opacity-30" aria-label="تكبير الخط">أ+</button>
      </div>

      {loading && (
        <div className="text-center py-20">
          <div className="animate-spin w-10 h-10 border-4 border-[var(--primary)] border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-[var(--text-muted)]">جاري تحميل الجزء...</p>
        </div>
      )}

      {error && (
        <div className="text-center py-20">
          <p className="text-[var(--danger)] mb-4">تعذر تحميل الجزء. تحقق من الاتصال بالإنترنت.</p>
          <button onClick={() => { setError(false); setVerses(null); fetchJuz(juzId).then(d => setVerses(d)).catch(() => setError(true)); }}
            className="px-4 py-2 bg-[var(--primary)] text-white rounded-lg text-sm">
            إعادة المحاولة
          </button>
        </div>
      )}

      {!loading && !error && (
        <div className="bg-[var(--card)] rounded-2xl border border-[var(--border)] p-6 md:p-10 shadow-sm">
          {groups.map((group) => (
            <div key={group.surahId} className="mb-8 last:mb-0">
              <div className="text-center mb-4 pb-3 border-b border-[var(--border)]">
                <Link href={`/surah/${group.surahId}`} className="text-[var(--primary)] hover:underline font-bold text-lg">
                  {surahs.find((s) => s.id === group.surahId)?.name}
                </Link>
              </div>
              <QuranText verses={group.verses} fontSize={fontSize} />
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export default function JuzPage() {
  const { id } = useParams<{ id: string }>();
  const juzId = parseInt(id);

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      <JuzContent key={juzId} juzId={juzId} />
    </div>
  );
}
