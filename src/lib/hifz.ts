"use client";

export interface MemorizedPage {
  page: number;
  surahId: number;
  surahName: string;
  memorizedAt: number;
  lastReviewedAt?: number;
  reviewCount: number;
}

const KEY = "hifz_memorized_v1";

export function getMemorizedPages(): MemorizedPage[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as MemorizedPage[];
  } catch { /* silent */ }
  return [];
}

export function saveMemorizedPages(arr: MemorizedPage[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(arr));
    window.dispatchEvent(new Event("hifz-changed"));
  } catch { /* silent */ }
}

export function isPageMemorized(page: number): boolean {
  return getMemorizedPages().some((p) => p.page === page);
}

export function toggleMemorized(page: number, surahId: number, surahName: string): boolean {
  const arr = getMemorizedPages();
  const idx = arr.findIndex((p) => p.page === page);
  if (idx >= 0) {
    arr.splice(idx, 1);
    saveMemorizedPages(arr);
    return false;
  }
  arr.push({
    page,
    surahId,
    surahName,
    memorizedAt: Date.now(),
    reviewCount: 0,
  });
  saveMemorizedPages(arr);
  return true;
}

export function markReviewed(page: number): void {
  const arr = getMemorizedPages();
  const found = arr.find((p) => p.page === page);
  if (found) {
    found.lastReviewedAt = Date.now();
    found.reviewCount += 1;
    saveMemorizedPages(arr);
  }
}

export function getReviewQueue(): MemorizedPage[] {
  const arr = getMemorizedPages();
  const now = Date.now();
  return arr
    .filter((p) => {
      const last = p.lastReviewedAt || p.memorizedAt;
      const days = Math.floor((now - last) / (24 * 60 * 60 * 1000));
      const interval = reviewIntervalDays(p.reviewCount);
      return days >= interval;
    })
    .sort((a, b) => (a.lastReviewedAt || a.memorizedAt) - (b.lastReviewedAt || b.memorizedAt));
}

function reviewIntervalDays(reviewCount: number): number {
  const schedule = [1, 3, 7, 14, 30, 60];
  return schedule[Math.min(reviewCount, schedule.length - 1)];
}

export const repeatOptions = [1, 3, 5, 7, 10];
