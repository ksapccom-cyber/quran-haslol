"use client";

import { useState, useRef } from "react";
import { reciters } from "@/lib/quran-api";

interface VerseAudioProps {
  surahId: number;
  verseNumber: number;
}

export default function VerseAudio({ surahId, verseNumber }: VerseAudioProps) {
  const [reciter, setReciter] = useState(reciters[0]);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const audioUrl = `https://download.quranicaudio.com/quran/${reciter.folder}/${String(surahId).padStart(3, "0")}${String(verseNumber).padStart(3, "0")}.mp3`;

  const togglePlay = async () => {
    if (!audioRef.current) {
      audioRef.current = new Audio(audioUrl);
      audioRef.current.addEventListener("ended", () => setPlaying(false));
    }

    if (playing) {
      audioRef.current.pause();
      setPlaying(false);
    } else {
      if (audioRef.current.src !== audioUrl) {
        audioRef.current.src = audioUrl;
        audioRef.current.load();
      }
      setLoading(true);
      try {
        await audioRef.current.play();
        setPlaying(true);
      } catch {
        /* silent */
      }
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-2 mt-3 pt-3 border-t border-[var(--border)]">
      <button
        onClick={togglePlay}
        disabled={loading}
        className="w-8 h-8 rounded-full bg-[var(--primary)] text-white flex items-center justify-center hover:bg-[var(--primary-light)] disabled:opacity-50 shrink-0"
      >
        {loading ? (
          <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
        ) : playing ? (
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" /></svg>
        ) : (
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
        )}
      </button>
      <span className="text-xs text-[var(--text-muted)]">استماع للآية</span>
      <select
        value={reciter.id}
        onChange={(e) => {
          const r = reciters.find((r) => r.id === e.target.value);
          if (r) {
            setReciter(r);
            if (audioRef.current) {
              audioRef.current.pause();
              setPlaying(false);
              audioRef.current.src = "";
            }
          }
        }}
        className="text-xs border border-[var(--border)] rounded px-2 py-1 bg-[var(--card)]"
      >
        {reciters.map((r) => (
          <option key={r.id} value={r.id}>{r.arabicName}</option>
        ))}
      </select>
    </div>
  );
}
