"use client";

export interface ReadingPosition {
  page: number;
  surahId: number;
  verseNumber: number;
  surahName: string;
  timestamp: number;
}

const STORAGE_KEY = "quran_reading_position";

export function saveReadingPosition(pos: Omit<ReadingPosition, "timestamp">): void {
  try {
    const data: ReadingPosition = { ...pos, timestamp: Date.now() };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
  }
}

export function getReadingPosition(): ReadingPosition | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ReadingPosition;
  } catch {
    return null;
  }
}

export function clearReadingPosition(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
  }
}
