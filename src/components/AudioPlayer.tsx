"use client";

import { useState, useRef, useEffect } from "react";
import { reciters, getAudioUrl, getAudioUrlAlt } from "@/lib/quran-api";

interface AudioPlayerProps {
  surahId: number;
  surahName: string;
}

export default function AudioPlayer({ surahId, surahName }: AudioPlayerProps) {
  const [selectedReciter, setSelectedReciter] = useState(reciters[0]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [showReciterList, setShowReciterList] = useState(false);
  const [useAltApi, setUseAltApi] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const audioUrl = useAltApi
    ? getAudioUrlAlt(selectedReciter.id, surahId)
    : getAudioUrl(selectedReciter.id, surahId);

  useEffect(() => {
    const audio = new Audio();
    audioRef.current = audio;

    audio.addEventListener("timeupdate", () => setCurrentTime(audio.currentTime));
    audio.addEventListener("loadedmetadata", () => {
      setDuration(audio.duration);
      setLoading(false);
      setError(false);
    });
    audio.addEventListener("ended", () => setIsPlaying(false));
    audio.addEventListener("error", () => {
      setError(true);
      setLoading(false);
      setIsPlaying(false);
    });
    audio.addEventListener("waiting", () => setLoading(true));
    audio.addEventListener("canplay", () => setLoading(false));

    return () => {
      audio.pause();
      audio.src = "";
    };
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      const wasPlaying = isPlaying;
      audioRef.current.pause();
      audioRef.current.src = audioUrl;
      audioRef.current.load();
      audioRef.current.volume = volume;
      if (wasPlaying) {
        const playPromise = audioRef.current.play();
        if (playPromise) playPromise.catch(() => {});
      }
      setError(false);
    }
  }, [audioUrl, surahId]); // eslint-disable-line react-hooks/exhaustive-deps

  const togglePlay = async () => {
    if (!audioRef.current) return;
    try {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        setLoading(true);
        setError(false);
        await audioRef.current.play();
        setIsPlaying(true);
        setLoading(false);
      }
    } catch {
      setError(true);
      setLoading(false);
    }
  };

  const seek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const changeVolume = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = parseFloat(e.target.value);
    setVolume(v);
    if (audioRef.current) audioRef.current.volume = v;
  };

  const selectReciter = (reciter: typeof reciters[0]) => {
    setSelectedReciter(reciter);
    setShowReciterList(false);
    setError(false);
  };

  const formatTime = (t: number) => {
    const m = Math.floor(t / 60);
    const s = Math.floor(t % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  return (
    <div className="bg-[var(--card)] rounded-xl border border-[var(--border)] p-4 space-y-3 shadow-sm">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-[var(--text-muted)]">استماع لسورة {surahName}</h3>
        <button
          onClick={() => setShowReciterList(!showReciterList)}
          className="text-xs bg-[var(--gold-light)] text-[var(--gold-dark)] px-3 py-1 rounded-full hover:bg-[var(--gold)] hover:text-white transition-colors"
        >
          {selectedReciter.arabicName} ▼
        </button>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={togglePlay}
          disabled={loading}
          className="w-12 h-12 rounded-full bg-[var(--primary)] text-white flex items-center justify-center hover:bg-[var(--primary-light)] transition-colors disabled:opacity-50 shrink-0"
          aria-label={isPlaying ? "إيقاف" : "تشغيل"}
        >
          {loading ? (
            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          ) : isPlaying ? (
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" /></svg>
          ) : (
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
          )}
        </button>

        <div className="flex-1 space-y-1">
          <input
            type="range"
            min={0}
            max={duration || 100}
            value={currentTime}
            onChange={seek}
            className="w-full h-1.5 bg-[var(--card-hover)] rounded-full appearance-none cursor-pointer accent-[var(--primary)]"
          />
          <div className="flex justify-between text-xs text-[var(--text-muted)]">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <svg className="w-4 h-4 text-[var(--text-muted)]" fill="currentColor" viewBox="0 0 24 24">
            <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0014 8.5v7a4.49 4.49 0 002.5-3.5zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
          </svg>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={changeVolume}
            className="w-16 h-1.5 bg-[var(--card-hover)] rounded-full appearance-none cursor-pointer accent-[var(--primary)]"
          />
        </div>
      </div>

      {error && (
        <div className="text-xs text-[var(--danger)] flex items-center justify-between">
          <span>تعذر التحميل من الخادم الأساسي</span>
          <button
            onClick={() => setUseAltApi(!useAltApi)}
            className="text-[var(--primary)] underline"
          >
            {useAltApi ? "العودة للخادم الأساسي" : "تجربة خادم بديل"}
          </button>
        </div>
      )}

      {showReciterList && (
        <div className="max-h-48 overflow-y-auto space-y-1 border-t border-[var(--border)] pt-2">
          {reciters.map((reciter) => (
            <button
              key={reciter.id}
              onClick={() => selectReciter(reciter)}
              className={`w-full text-right px-3 py-2 rounded-lg text-sm transition-colors ${
                selectedReciter.id === reciter.id
                  ? "bg-[var(--primary)] text-white"
                  : "hover:bg-[var(--gold-light)] text-[var(--foreground)]"
              }`}
            >
              {reciter.arabicName}
              <span className={`mr-2 text-xs ${selectedReciter.id === reciter.id ? "text-white/70" : "text-[var(--text-muted)]"}`}>
                {reciter.name}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
