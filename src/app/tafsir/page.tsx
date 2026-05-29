"use client";

import { useState, useEffect } from "react";
import { surahs } from "@/data/surahs";
import { fetchSurah, fetchTafsir } from "@/lib/quran-api";

export default function TafsirPage() {
  const [surahId, setSurahId] = useState(1);
  const [verseNum, setVerseNum] = useState(1);
  const [maxVerses, setMaxVerses] = useState(7);
  const [verseText, setVerseText] = useState("");
  const [tafsir, setTafsir] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const s = surahs.find((s) => s.id === surahId);
    if (s) setMaxVerses(s.totalVerses);
  }, [surahId]);

  useEffect(() => {
    if (verseNum < 1) setVerseNum(1);
    if (verseNum > maxVerses) setVerseNum(maxVerses);
  }, [verseNum, maxVerses]);

  const load = async (sid: number, vn: number) => {
    setLoading(true);
    setVerseText("");
    setTafsir("");
    try {
      const data = await fetchSurah(sid);
      const v = data.verses.find((vv) => vv.number === vn);
      if (v) setVerseText(v.text);
      const t = await fetchTafsir(sid, vn);
      setTafsir(t || "لم يتم العثور على تفسير لهذه الآية");
    } catch {
      setTafsir("تعذر تحميل التفسير");
    }
    setLoading(false);
  };

  useEffect(() => {
    load(surahId, verseNum);
  }, [surahId, verseNum]);

  const goNext = () => {
    if (verseNum < maxVerses) setVerseNum(verseNum + 1);
    else if (surahId < 114) { setSurahId(surahId + 1); setVerseNum(1); }
  };

  const goPrev = () => {
    if (verseNum > 1) setVerseNum(verseNum - 1);
    else if (surahId > 1) {
      const prev = surahs.find((s) => s.id === surahId - 1);
      if (prev) { setSurahId(surahId - 1); setVerseNum(prev.totalVerses); }
    }
  };

  const surah = surahs.find((s) => s.id === surahId);

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold text-center text-[var(--primary-dark)] mb-6">التفسير الميسر</h1>

      <div className="flex gap-3 mb-6 flex-wrap">
        <div className="flex-1 min-w-[200px]">
          <label className="text-xs text-[var(--text-muted)] block mb-1">السورة</label>
          <select
            value={surahId}
            onChange={(e) => { setSurahId(Number(e.target.value)); setVerseNum(1); }}
            className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm bg-[var(--card)] text-[var(--foreground)]"
          >
            {surahs.map((s) => (
              <option key={s.id} value={s.id}>{s.id}. {s.name}</option>
            ))}
          </select>
        </div>
        <div className="w-28">
          <label className="text-xs text-[var(--text-muted)] block mb-1">الآية</label>
          <select
            value={verseNum}
            onChange={(e) => setVerseNum(Number(e.target.value))}
            className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm bg-[var(--card)] text-[var(--foreground)]"
          >
            {Array.from({ length: maxVerses }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="animate-pulse space-y-4">
          <div className="h-12 bg-[var(--card-hover)] rounded-lg w-3/4 mx-auto" />
          <div className="h-4 bg-[var(--card-hover)] rounded w-full" />
          <div className="h-4 bg-[var(--card-hover)] rounded w-5/6" />
          <div className="h-4 bg-[var(--card-hover)] rounded w-4/6" />
        </div>
      ) : (
        <>
          {verseText && (
            <div className="quran-text text-2xl text-center p-6 bg-[var(--gold-light)] rounded-xl mb-6 leading-relaxed">
              {verseText}
              <span className="ayah-number mr-2" />
            </div>
          )}

          {surah && (
            <div className="text-center text-sm text-[var(--text-muted)] mb-4">
              سورة {surah.name} - آية {verseNum}
            </div>
          )}

          <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-6 leading-relaxed">
            <h3 className="text-sm font-medium text-[var(--primary)] mb-3">التفسير الميسر:</h3>
            <p className="text-[var(--foreground)] leading-relaxed whitespace-pre-wrap">{tafsir}</p>
          </div>

          <div className="flex justify-between mt-6 gap-3">
            <button
              onClick={goPrev}
              className="flex-1 px-4 py-2.5 border border-[var(--border)] rounded-lg text-sm hover:bg-[var(--card-hover)] text-[var(--foreground)]"
            >
              ← الآية السابقة
            </button>
            <button
              onClick={goNext}
              className="flex-1 px-4 py-2.5 bg-[var(--primary)] text-white rounded-lg text-sm hover:bg-[var(--primary-light)]"
            >
              الآية التالية →
            </button>
          </div>
        </>
      )}
    </div>
  );
}
