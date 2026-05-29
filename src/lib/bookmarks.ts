"use client";

export interface Bookmark {
  surahId: number;
  verseNumber: number;
  page: number;
  text: string;
  surahName: string;
  note?: string;
  timestamp: number;
}

const KEY = "quran_bookmarks";

export function getBookmarks(): Bookmark[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    return JSON.parse(raw) as Bookmark[];
  } catch {
    return [];
  }
}

export function saveBookmark(b: Omit<Bookmark, "timestamp">): void {
  try {
    const all = getBookmarks();
    if (all.some((x) => x.surahId === b.surahId && x.verseNumber === b.verseNumber)) return;
    all.unshift({ ...b, timestamp: Date.now() });
    localStorage.setItem(KEY, JSON.stringify(all));
    window.dispatchEvent(new Event("bookmarks-changed"));
  } catch {
    /* silent */
  }
}

export function removeBookmark(surahId: number, verseNumber: number): void {
  try {
    const all = getBookmarks().filter((x) => !(x.surahId === surahId && x.verseNumber === verseNumber));
    localStorage.setItem(KEY, JSON.stringify(all));
    window.dispatchEvent(new Event("bookmarks-changed"));
  } catch {
    /* silent */
  }
}

export function toggleBookmark(b: Omit<Bookmark, "timestamp">): boolean {
  if (isBookmarked(b.surahId, b.verseNumber)) {
    removeBookmark(b.surahId, b.verseNumber);
    return false;
  }
  saveBookmark(b);
  return true;
}

export function isBookmarked(surahId: number, verseNumber: number): boolean {
  return getBookmarks().some((x) => x.surahId === surahId && x.verseNumber === verseNumber);
}

export function updateBookmarkNote(surahId: number, verseNumber: number, note: string): void {
  try {
    const all = getBookmarks().map((x) =>
      x.surahId === surahId && x.verseNumber === verseNumber ? { ...x, note } : x
    );
    localStorage.setItem(KEY, JSON.stringify(all));
    window.dispatchEvent(new Event("bookmarks-changed"));
  } catch {
    /* silent */
  }
}
