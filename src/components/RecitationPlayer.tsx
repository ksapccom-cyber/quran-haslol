"use client";

import { useEffect, useRef, useState } from "react";
import { reciters } from "@/lib/quran-api";
import { useReadingFont } from "@/lib/fontScale";

type VerseData = { number: number; globalNumber?: number; text: string; page: number; juz: number };

interface RecitationPlayerProps {
  surahId: number;
  surahName: string;
  verses: VerseData[];
}

export default function RecitationPlayer({ surahId, surahName, verses }: RecitationPlayerProps) {
  const [reciter, setReciter] = useState(reciters[0]);
  const [showReciterList, setShowReciterList] = useState(false);
  const [currentVerseIndex, setCurrentVerseIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [volume, setVolume] = useState(1);
  const { size: fontSize, increase: increaseFont, decrease: decreaseFont, canIncrease, canDecrease } = useReadingFont();
  const [autoScroll, setAutoScroll] = useState(true);
  const [repeatCount, setRepeatCount] = useState(1);
  const [currentRepeat, setCurrentRepeat] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const verseRefs = useRef<(HTMLDivElement | null)[]>([]);
  const stoppedRef = useRef(true);
  const playTokenRef = useRef(0);
  const repeatCountRef = useRef(1);
  const currentRepeatRef = useRef(0);

  useEffect(() => { repeatCountRef.current = repeatCount; }, [repeatCount]);
  useEffect(() => { currentRepeatRef.current = currentRepeat; }, [currentRepeat]);

  const getPrimaryUrl = (verse: VerseData) => {
    if (verse.globalNumber) {
      return `https://cdn.islamic.network/quran/audio/128/${reciter.verseEdition}/${verse.globalNumber}.mp3`;
    }
    return null;
  };

  const getFallbackUrl = (verse: VerseData) => {
    const padded = String(surahId).padStart(3, "0") + String(verse.number).padStart(3, "0");
    return `https://everyayah.com/data/${reciterEveryAyahFolder(reciter.id)}/${padded}.mp3`;
  };

  function reciterEveryAyahFolder(id: string): string {
    const m: Record<string, string> = {
      "mishaari_raashid_al_3afaasee": "Alafasy_128kbps",
      "abdurrahmaan_as-sudays": "Abdurrahmaan_As-Sudais_192kbps",
      "abdul_basit_murattal": "Abdul_Basit_Murattal_64kbps",
      "sa3ood_al-shuraym": "Saood_ash-Shuraym_128kbps",
      "muhammad_ayyub": "Muhammad_Ayyoub_128kbps",
      "mahmood_khaleel_al-husaree": "Husary_128kbps",
      "muhammad_siddeeq_al-minshaawee": "Minshawy_Murattal_128kbps",
      "muhammad_jibreel": "Muhammad_Jibreel_128kbps",
    };
    return m[id] || "Alafasy_128kbps";
  }

  useEffect(() => {
    const audio = new Audio();
    audioRef.current = audio;
    audio.volume = volume;

    return () => {
      audio.pause();
      audio.src = "";
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const hardStop = () => {
    stoppedRef.current = true;
    playTokenRef.current += 1;
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.oncanplay = null;
      audioRef.current.pause();
      audioRef.current.removeAttribute("src");
      audioRef.current.load();
    }
    setIsPlaying(false);
    setLoading(false);
  };

  useEffect(() => {
    hardStop();
    setCurrentVerseIndex(0);
    setError(false);
  }, [surahId, reciter.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (autoScroll && verseRefs.current[currentVerseIndex]) {
      verseRefs.current[currentVerseIndex]?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [currentVerseIndex, autoScroll]);

  const playVerse = async (index: number, useFallback = false) => {
    if (!audioRef.current || index >= verses.length) {
      setIsPlaying(false);
      setLoading(false);
      return;
    }

    stoppedRef.current = false;
    playTokenRef.current += 1;
    const token = playTokenRef.current;

    const verse = verses[index];
    const primary = getPrimaryUrl(verse);
    const fallback = getFallbackUrl(verse);
    const url = useFallback || !primary ? fallback : primary;

    setLoading(true);
    setError(false);

    audioRef.current.onended = null;
    audioRef.current.onerror = null;
    audioRef.current.oncanplay = null;
    audioRef.current.pause();
    audioRef.current.src = url;
    audioRef.current.volume = volume;

    audioRef.current.onended = () => {
      if (stoppedRef.current || token !== playTokenRef.current) return;
      const r = currentRepeatRef.current + 1;
      if (r < repeatCountRef.current) {
        setCurrentRepeat(r);
        currentRepeatRef.current = r;
        playVerse(index);
        return;
      }
      setCurrentRepeat(0);
      currentRepeatRef.current = 0;
      const next = index + 1;
      if (next < verses.length) {
        setCurrentVerseIndex(next);
        playVerse(next);
      } else {
        setIsPlaying(false);
        setLoading(false);
      }
    };

    audioRef.current.onerror = () => {
      if (stoppedRef.current || token !== playTokenRef.current) return;
      if (!useFallback && primary) {
        playVerse(index, true);
      } else {
        setError(true);
        setLoading(false);
        setIsPlaying(false);
      }
    };

    audioRef.current.oncanplay = () => {
      if (stoppedRef.current || token !== playTokenRef.current) return;
      setLoading(false);
    };

    try {
      await audioRef.current.play();
      if (stoppedRef.current || token !== playTokenRef.current) {
        audioRef.current?.pause();
        return;
      }
      setIsPlaying(true);
      setLoading(false);
    } catch {
      if (stoppedRef.current || token !== playTokenRef.current) return;
      if (!useFallback && primary) {
        playVerse(index, true);
      } else {
        setError(true);
        setLoading(false);
        setIsPlaying(false);
      }
    }
  };

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying || loading) {
      hardStop();
    } else {
      playVerse(currentVerseIndex);
    }
  };

  const jumpToVerse = (index: number) => {
    const wasPlaying = isPlaying;
    hardStop();
    setCurrentVerseIndex(index);
    if (wasPlaying) {
      setTimeout(() => playVerse(index), 30);
    }
  };

  const skipForward = () => {
    const next = Math.min(verses.length - 1, currentVerseIndex + 1);
    const wasPlaying = isPlaying;
    hardStop();
    setCurrentVerseIndex(next);
    if (wasPlaying) setTimeout(() => playVerse(next), 30);
  };

  const skipBack = () => {
    const prev = Math.max(0, currentVerseIndex - 1);
    const wasPlaying = isPlaying;
    hardStop();
    setCurrentVerseIndex(prev);
    if (wasPlaying) setTimeout(() => playVerse(prev), 30);
  };

  const changeVolume = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = parseFloat(e.target.value);
    setVolume(v);
    if (audioRef.current) audioRef.current.volume = v;
  };

  const selectReciter = (r: typeof reciters[0]) => {
    hardStop();
    setReciter(r);
    setShowReciterList(false);
  };

  return (
    <div className="space-y-4">
      <div className="bg-[var(--card)] rounded-2xl border border-[var(--border)] shadow-sm overflow-hidden">
        <div className="bg-gradient-to-l from-[var(--primary-dark)] to-[var(--primary)] text-white p-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center backdrop-blur">
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z"/>
                </svg>
              </div>
              <div>
                <h2 className="text-lg font-bold">{surahName}</h2>
                <p className="text-xs opacity-90">
                  الآية {currentVerseIndex + 1} من {verses.length}
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowReciterList(!showReciterList)}
              className="text-sm bg-white/20 hover:bg-white/30 backdrop-blur px-4 py-2 rounded-full transition-colors flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z"/>
              </svg>
              {reciter.arabicName}
            </button>
          </div>
        </div>

        {showReciterList && (
          <div className="max-h-56 overflow-y-auto border-b border-[var(--border)] bg-[var(--card-hover)]">
            {reciters.map((r) => (
              <button
                key={r.id}
                onClick={() => selectReciter(r)}
                className={`w-full text-right px-4 py-3 text-sm transition-colors flex items-center justify-between ${
                  reciter.id === r.id
                    ? "bg-[var(--primary)] text-white"
                    : "hover:bg-[var(--gold-light)] text-[var(--foreground)]"
                }`}
              >
                <span className="font-medium">{r.arabicName}</span>
                <span className={`text-xs ${reciter.id === r.id ? "text-white/70" : "text-[var(--text-muted)]"}`}>
                  {r.name}
                </span>
              </button>
            ))}
          </div>
        )}

        <div className="p-4 space-y-3">
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={skipBack}
              disabled={currentVerseIndex === 0}
              className="w-10 h-10 rounded-full bg-[var(--card-hover)] flex items-center justify-center hover:bg-[var(--gold-light)] disabled:opacity-30 transition-colors"
              aria-label="الآية السابقة"
            >
              <svg className="w-5 h-5 text-[var(--foreground)]" fill="currentColor" viewBox="0 0 24 24">
                <path d="M6 6h2v12H6V6zm3.5 6l8.5 6V6l-8.5 6z"/>
              </svg>
            </button>

            <button
              onClick={togglePlay}
              disabled={loading}
              className="w-14 h-14 rounded-full bg-[var(--primary)] text-white flex items-center justify-center hover:bg-[var(--primary-light)] transition-colors disabled:opacity-50 shadow-lg"
              aria-label={isPlaying ? "إيقاف" : "تشغيل"}
            >
              {loading ? (
                <svg className="animate-spin h-6 w-6" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              ) : isPlaying ? (
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" /></svg>
              ) : (
                <svg className="w-6 h-6 mr-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
              )}
            </button>

            <button
              onClick={skipForward}
              disabled={currentVerseIndex >= verses.length - 1}
              className="w-10 h-10 rounded-full bg-[var(--card-hover)] flex items-center justify-center hover:bg-[var(--gold-light)] disabled:opacity-30 transition-colors"
              aria-label="الآية التالية"
            >
              <svg className="w-5 h-5 text-[var(--foreground)]" fill="currentColor" viewBox="0 0 24 24">
                <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/>
              </svg>
            </button>
          </div>

          <div className="w-full bg-[var(--card-hover)] rounded-full h-1.5 overflow-hidden">
            <div
              className="h-full bg-[var(--primary)] transition-all duration-300"
              style={{ width: `${((currentVerseIndex + 1) / verses.length) * 100}%` }}
            />
          </div>

          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-[var(--text-muted)]" fill="currentColor" viewBox="0 0 24 24">
                <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0014 8.5v7a4.49 4.49 0 002.5-3.5z" />
              </svg>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={volume}
                onChange={changeVolume}
                className="w-20 h-1.5 bg-[var(--card-hover)] rounded-full appearance-none cursor-pointer accent-[var(--primary)]"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-[var(--text-muted)] cursor-pointer">
              <input
                type="checkbox"
                checked={autoScroll}
                onChange={(e) => setAutoScroll(e.target.checked)}
                className="w-4 h-4 accent-[var(--primary)]"
              />
              تمرير تلقائي
            </label>

            <div className="flex items-center gap-1.5">
              <label htmlFor="repeat" className="text-xs text-[var(--text-muted)]">تكرار الآية:</label>
              <select
                id="repeat"
                value={repeatCount}
                onChange={(e) => {
                  setRepeatCount(parseInt(e.target.value));
                  setCurrentRepeat(0);
                }}
                className="text-xs bg-[var(--card-hover)] border border-[var(--border)] rounded px-2 py-1 text-[var(--foreground)]"
              >
                {[1, 3, 5, 7, 10].map((n) => (
                  <option key={n} value={n}>{n === 1 ? "بدون" : `${n} مرات`}</option>
                ))}
              </select>
              {repeatCount > 1 && isPlaying && (
                <span className="text-xs text-[var(--primary)] font-bold">
                  ({currentRepeat + 1}/{repeatCount})
                </span>
              )}
            </div>

            <div className="flex items-center gap-1">
              <button type="button" onClick={decreaseFont} disabled={!canDecrease} className="w-7 h-7 rounded bg-[var(--card-hover)] text-xs text-[var(--foreground)] hover:opacity-80 disabled:opacity-30" aria-label="تصغير الخط">أ-</button>
              <span className="text-xs text-[var(--text-muted)] w-6 text-center">{fontSize}</span>
              <button type="button" onClick={increaseFont} disabled={!canIncrease} className="w-7 h-7 rounded bg-[var(--card-hover)] text-base text-[var(--foreground)] hover:opacity-80 disabled:opacity-30" aria-label="تكبير الخط">أ+</button>
            </div>
          </div>

          {error && (
            <div className="text-xs text-[var(--danger)] text-center bg-[var(--danger)]/10 py-2 rounded-lg">
              تعذر تحميل الصوت. حاول قارئاً آخر أو تحقق من الاتصال.
            </div>
          )}
        </div>
      </div>

      <div className="bg-[var(--card)] rounded-2xl border border-[var(--border)] p-4 md:p-8 shadow-sm">
        <div
          className="quran-text leading-[2.6] text-justify"
          style={{ fontSize: `${fontSize}px`, direction: "rtl", textAlign: "justify" }}
        >
          {verses.map((verse, i) => (
            <span
              key={verse.number}
              ref={(el) => { verseRefs.current[i] = el as unknown as HTMLDivElement; }}
              onClick={() => jumpToVerse(i)}
              className={`cursor-pointer transition-all duration-300 rounded-lg px-1 ${
                i === currentVerseIndex
                  ? "bg-[var(--gold-light)] text-[var(--primary-dark)] font-medium shadow-sm"
                  : "hover:bg-[var(--card-hover)]"
              }`}
              title={`الآية ${verse.number} • صفحة ${verse.page} • الجزء ${verse.juz}`}
            >
              {verse.text}
              <span
                className={`inline-flex items-center justify-center mx-1 rounded-full text-[0.55em] font-bold border ${
                  i === currentVerseIndex
                    ? "bg-[var(--primary)] text-white border-[var(--primary)]"
                    : "border-[var(--gold-dark)] text-[var(--gold-dark)] bg-[var(--gold-light)]"
                }`}
                style={{ width: "1.9em", height: "1.9em", verticalAlign: "middle" }}
              >
                {verse.number}
              </span>
              {" "}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
