"use client";

import { useEffect, useState } from "react";
import { Bookmark, getBookmarks, removeBookmark, updateBookmarkNote } from "@/lib/bookmarks";
import Link from "next/link";

export default function BookmarksPage() {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [editingNote, setEditingNote] = useState<string | null>(null);
  const [noteText, setNoteText] = useState("");

  const load = () => setBookmarks(getBookmarks());

  useEffect(() => {
    load();
    const handler = () => load();
    window.addEventListener("bookmarks-changed", handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener("bookmarks-changed", handler);
      window.removeEventListener("storage", handler);
    };
  }, []);

  const handleRemove = (b: Bookmark) => {
    removeBookmark(b.surahId, b.verseNumber);
    load();
  };

  const startEdit = (b: Bookmark) => {
    setEditingNote(`${b.surahId}-${b.verseNumber}`);
    setNoteText(b.note || "");
  };

  const saveNote = (b: Bookmark) => {
    updateBookmarkNote(b.surahId, b.verseNumber, noteText);
    setEditingNote(null);
    load();
  };

  const formatDate = (ts: number) => {
    const d = new Date(ts);
    return d.toLocaleDateString("ar-SA");
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <div className="text-center mb-6 fade-in">
        <div className="inline-flex items-center gap-2 bg-[var(--gold-light)] text-[var(--gold-dark)] px-4 py-1 rounded-full text-xs font-medium mb-3">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2z" />
          </svg>
          علامات الحفظ
        </div>
        <h1 className="text-3xl font-bold text-[var(--primary-dark)]">علاماتي</h1>
        <p className="text-[var(--text-muted)] text-sm mt-1">احفظ مواضع تكرارك والآيات المهمة للعودة إليها</p>
      </div>

      {bookmarks.length === 0 ? (
        <div className="text-center py-16 bg-[var(--card)] rounded-2xl border border-[var(--border)]">
          <svg className="w-16 h-16 mx-auto text-[var(--text-muted)] mb-4 opacity-50" fill="currentColor" viewBox="0 0 24 24">
            <path d="M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2z" />
          </svg>
          <p className="text-[var(--text-muted)] mb-4">لا توجد علامات محفوظة بعد</p>
          <p className="text-xs text-[var(--text-muted)] mb-4">
            افتح أي آية في المصحف واضغط &quot;إضافة علامة حفظ&quot; لحفظها هنا
          </p>
          <Link href="/page/1" className="inline-block px-5 py-2 bg-[var(--primary)] text-white rounded-lg text-sm">
            افتح المصحف
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {bookmarks.map((b) => (
            <div key={`${b.surahId}-${b.verseNumber}`} className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between gap-3 mb-3 flex-wrap">
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-full bg-[var(--gold-light)] flex items-center justify-center text-[var(--gold-dark)] font-bold text-xs">
                    {b.verseNumber}
                  </div>
                  <div>
                    <p className="font-bold text-[var(--primary-dark)]">{b.surahName}</p>
                    <p className="text-[10px] text-[var(--text-muted)]">
                      صفحة {b.page} • آية {b.verseNumber} • {formatDate(b.timestamp)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Link
                    href={`/page/${b.page}`}
                    className="px-3 py-1.5 bg-[var(--primary)] text-white rounded-lg text-xs hover:opacity-90"
                  >
                    اذهب للصفحة
                  </Link>
                  <Link
                    href={`/surah/${b.surahId}`}
                    className="px-3 py-1.5 bg-[var(--gold-light)] text-[var(--gold-dark)] rounded-lg text-xs hover:opacity-90"
                  >
                    استمع
                  </Link>
                  <button
                    onClick={() => handleRemove(b)}
                    className="w-8 h-8 rounded-lg bg-[var(--danger)]/10 text-[var(--danger)] hover:bg-[var(--danger)]/20 flex items-center justify-center"
                    aria-label="حذف"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" />
                    </svg>
                  </button>
                </div>
              </div>
              <p className="quran-text text-xl text-[var(--foreground)] leading-relaxed border-r-4 border-[var(--gold)] pr-3 mb-2">
                {b.text}
              </p>
              {editingNote === `${b.surahId}-${b.verseNumber}` ? (
                <div className="flex gap-2 mt-2">
                  <input
                    type="text"
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="أضف ملاحظة..."
                    className="flex-1 px-3 py-1.5 border border-[var(--border)] rounded text-sm bg-[var(--card)] text-[var(--foreground)]"
                    autoFocus
                  />
                  <button onClick={() => saveNote(b)} className="px-3 py-1.5 bg-[var(--primary)] text-white rounded text-xs">حفظ</button>
                  <button onClick={() => setEditingNote(null)} className="px-3 py-1.5 bg-[var(--card-hover)] text-[var(--foreground)] rounded text-xs">إلغاء</button>
                </div>
              ) : b.note ? (
                <div onClick={() => startEdit(b)} className="cursor-pointer bg-[var(--card-hover)] px-3 py-2 rounded text-xs text-[var(--text-muted)] mt-2 hover:opacity-80 flex items-start gap-2">
                  <svg className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[var(--gold)]" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a.996.996 0 000-1.41l-2.34-2.34a.996.996 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
                  </svg>
                  <span>{b.note}</span>
                </div>
              ) : (
                <button onClick={() => startEdit(b)} className="text-xs text-[var(--primary)] hover:underline mt-2">
                  + إضافة ملاحظة
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
