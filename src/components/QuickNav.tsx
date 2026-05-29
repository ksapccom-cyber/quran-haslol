"use client";

import { useState } from "react";
import { surahs } from "@/data/surahs";

interface QuickNavProps {
  currentPage: number;
  onNavigate: (page: number) => void;
}

export default function QuickNav({ currentPage, onNavigate }: QuickNavProps) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"surah" | "page" | "verse">("page");
  const [selectedSurah, setSelectedSurah] = useState(1);
  const [selectedVerse, setSelectedVerse] = useState(1);
  const [pageInput, setPageInput] = useState(String(currentPage));
  const [surahSearch, setSurahSearch] = useState("");

  const filteredSurahs = surahs.filter(
    (s) => s.name.includes(surahSearch) || s.transliteration.toLowerCase().includes(surahSearch.toLowerCase())
  );

  const handleSurahSelect = (surahId: number) => {
    const surah = surahs.find((s) => s.id === surahId);
    if (surah) {
      onNavigate(surah.startPage);
      setOpen(false);
    }
  };

  const handlePageGo = () => {
    const p = parseInt(pageInput);
    if (p >= 1 && p <= 604) {
      onNavigate(p);
      setOpen(false);
    }
  };

  const handleVerseGo = () => {
    const surah = surahs.find((s) => s.id === selectedSurah);
    if (surah) {
      onNavigate(surah.startPage);
      setOpen(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="px-4 py-2 bg-[var(--primary)] text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity inline-flex items-center gap-2"
      >
        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 010-5 2.5 2.5 0 010 5z" />
        </svg>
        الانتقال إلى
      </button>

      {open && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4" onClick={() => setOpen(false)}>
          <div className="bg-[var(--card)] rounded-2xl w-full max-w-md max-h-[80vh] overflow-hidden shadow-xl border border-[var(--border)]" onClick={(e) => e.stopPropagation()}>
            <div className="flex border-b border-[var(--border)]">
              {(["page", "surah", "verse"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`flex-1 py-3 text-sm font-medium transition-colors ${
                    tab === t ? "bg-[var(--primary)] text-white" : "text-[var(--text-muted)] hover:bg-[var(--card-hover)]"
                  }`}
                >
                  {t === "page" ? "صفحة" : t === "surah" ? "سورة" : "آية"}
                </button>
              ))}
            </div>

            <div className="p-4 overflow-y-auto max-h-[60vh]">
              {tab === "page" && (
                <div className="space-y-3">
                  <p className="text-sm text-[var(--text-muted)]">رقم الصفحة (1 - 604):</p>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={1}
                      max={604}
                      value={pageInput}
                      onChange={(e) => setPageInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handlePageGo()}
                      className="flex-1 px-4 py-2 border border-[var(--border)] rounded-lg text-sm bg-[var(--card)] text-[var(--foreground)]"
                      autoFocus
                    />
                    <button onClick={handlePageGo} className="px-4 py-2 bg-[var(--primary)] text-white rounded-lg text-sm">
                      اذهب
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {[1, 50, 100, 150, 200, 250, 300, 350, 400, 450, 500, 550, 604].map((p) => (
                      <button
                        key={p}
                        onClick={() => { onNavigate(p); setOpen(false); }}
                        className={`px-2 py-1 text-xs rounded ${
                          p === currentPage ? "bg-[var(--primary)] text-white" : "bg-[var(--card-hover)] text-[var(--text-muted)] hover:bg-[var(--border)]"
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {tab === "surah" && (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={surahSearch}
                    onChange={(e) => setSurahSearch(e.target.value)}
                    placeholder="ابحث عن سورة..."
                    className="w-full px-4 py-2 border border-[var(--border)] rounded-lg text-sm bg-[var(--card)] text-[var(--foreground)]"
                    autoFocus
                  />
                  <div className="max-h-60 overflow-y-auto space-y-1">
                    {filteredSurahs.map((s) => (
                      <button
                        key={s.id}
                        onClick={() => handleSurahSelect(s.id)}
                        className="w-full text-right px-3 py-2 rounded-lg text-sm hover:bg-[var(--card-hover)] flex justify-between items-center"
                      >
                        <span>{s.name}</span>
                        <span className="text-xs text-[var(--text-muted)]">صفحة {s.startPage}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {tab === "verse" && (
                <div className="space-y-3">
                  <div>
                    <p className="text-sm text-[var(--text-muted)] mb-1">السورة:</p>
                    <select
                      value={selectedSurah}
                      onChange={(e) => setSelectedSurah(parseInt(e.target.value))}
                      className="w-full px-4 py-2 border border-[var(--border)] rounded-lg text-sm bg-[var(--card)] text-[var(--foreground)]"
                    >
                      {surahs.map((s) => (
                        <option key={s.id} value={s.id}>{s.id}. {s.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <p className="text-sm text-[var(--text-muted)] mb-1">رقم الآية:</p>
                    <input
                      type="number"
                      min={1}
                      value={selectedVerse}
                      onChange={(e) => setSelectedVerse(parseInt(e.target.value))}
                      className="w-full px-4 py-2 border border-[var(--border)] rounded-lg text-sm bg-[var(--card)] text-[var(--foreground)]"
                    />
                  </div>
                  <button onClick={handleVerseGo} className="w-full py-2 bg-[var(--primary)] text-white rounded-lg text-sm">
                    اذهب إلى الآية
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
