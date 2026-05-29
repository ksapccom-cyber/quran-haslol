"use client";

import { surahs } from "@/data/surahs";

export interface DailyVerse {
  surahId: number;
  verseNumber: number;
  text: string;
  surahName: string;
}

const CURATED: Array<{ surahId: number; verseNumber: number }> = [
  { surahId: 2, verseNumber: 255 },
  { surahId: 2, verseNumber: 152 },
  { surahId: 2, verseNumber: 286 },
  { surahId: 3, verseNumber: 173 },
  { surahId: 6, verseNumber: 162 },
  { surahId: 9, verseNumber: 51 },
  { surahId: 11, verseNumber: 88 },
  { surahId: 13, verseNumber: 28 },
  { surahId: 14, verseNumber: 7 },
  { surahId: 16, verseNumber: 18 },
  { surahId: 17, verseNumber: 23 },
  { surahId: 17, verseNumber: 80 },
  { surahId: 18, verseNumber: 10 },
  { surahId: 20, verseNumber: 25 },
  { surahId: 23, verseNumber: 118 },
  { surahId: 25, verseNumber: 74 },
  { surahId: 27, verseNumber: 19 },
  { surahId: 28, verseNumber: 24 },
  { surahId: 33, verseNumber: 41 },
  { surahId: 39, verseNumber: 53 },
  { surahId: 40, verseNumber: 60 },
  { surahId: 42, verseNumber: 19 },
  { surahId: 47, verseNumber: 7 },
  { surahId: 50, verseNumber: 16 },
  { surahId: 55, verseNumber: 13 },
  { surahId: 57, verseNumber: 4 },
  { surahId: 65, verseNumber: 3 },
  { surahId: 67, verseNumber: 1 },
  { surahId: 73, verseNumber: 8 },
  { surahId: 94, verseNumber: 5 },
  { surahId: 103, verseNumber: 1 },
  { surahId: 112, verseNumber: 1 },
];

function todayIndex(): number {
  const d = new Date();
  const dayOfYear = Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / (1000 * 60 * 60 * 24));
  return dayOfYear % CURATED.length;
}

export async function fetchDailyVerse(): Promise<DailyVerse | null> {
  const pick = CURATED[todayIndex()];
  const cacheKey = `daily_verse_${new Date().toDateString()}_${pick.surahId}_${pick.verseNumber}`;
  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached) return JSON.parse(cached) as DailyVerse;
  } catch { /* silent */ }

  try {
    const res = await fetch(`https://api.alquran.cloud/v1/ayah/${pick.surahId}:${pick.verseNumber}/quran-uthmani`);
    const json = await res.json();
    const text = json?.data?.text;
    if (!text) return null;
    const surah = surahs.find((s) => s.id === pick.surahId);
    const dv: DailyVerse = {
      surahId: pick.surahId,
      verseNumber: pick.verseNumber,
      text,
      surahName: surah?.name || "",
    };
    try { localStorage.setItem(cacheKey, JSON.stringify(dv)); } catch { /* silent */ }
    return dv;
  } catch {
    return null;
  }
}
