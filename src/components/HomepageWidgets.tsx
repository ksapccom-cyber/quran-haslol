"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchDailyVerse, DailyVerse } from "@/lib/dailyVerse";
import { fetchHijriToday, getNextEvent, HijriResponse, IslamicEvent } from "@/lib/hijri";
import { getStreak, getPagesReadToday, getKhatma, refreshStreakStatus } from "@/lib/khatma";
import { shareVerse } from "@/lib/shareVerse";

export default function HomepageWidgets() {
  const [verse, setVerse] = useState<DailyVerse | null>(null);
  const [hijri, setHijri] = useState<HijriResponse | null>(null);
  const [nextEvent, setNextEvent] = useState<{ event: IslamicEvent; daysLeft: number } | null>(null);
  const [streak, setStreak] = useState(0);
  const [todayCount, setTodayCount] = useState(0);
  const [dailyGoal, setDailyGoalState] = useState(20);
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    fetchDailyVerse().then(setVerse);
    fetchHijriToday().then((h) => {
      setHijri(h);
      if (h) getNextEvent(h.hijri).then(setNextEvent);
    });
    setStreak(refreshStreakStatus().current);
    setTodayCount(getPagesReadToday());
    setDailyGoalState(getKhatma().goalPagesPerDay);
    const handler = () => {
      setStreak(getStreak().current);
      setTodayCount(getPagesReadToday());
      setDailyGoalState(getKhatma().goalPagesPerDay);
    };
    window.addEventListener("khatma-changed", handler);
    window.addEventListener("streak-changed", handler);
    return () => {
      window.removeEventListener("khatma-changed", handler);
      window.removeEventListener("streak-changed", handler);
    };
  }, []);

  const handleShare = async () => {
    if (!verse) return;
    setSharing(true);
    try {
      await shareVerse({
        text: verse.text,
        surahName: verse.surahName,
        verseNumber: verse.verseNumber,
      });
    } catch { /* silent */ }
    setSharing(false);
  };

  const dailyProgress = Math.min(100, (todayCount / dailyGoal) * 100);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
      <div className="lg:col-span-2 bg-gradient-to-l from-[var(--primary-dark)] to-[var(--primary)] text-white rounded-2xl p-5 shadow-lg">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs bg-white/20 px-3 py-1 rounded-full">آية اليوم</span>
          {verse && (
            <button
              type="button"
              onClick={handleShare}
              disabled={sharing}
              className="text-xs bg-white/20 hover:bg-white/30 px-3 py-1 rounded-full inline-flex items-center gap-1 disabled:opacity-50"
            >
              <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92-1.31-2.92-2.92-2.92z" />
              </svg>
              مشاركة
            </button>
          )}
        </div>
        {verse ? (
          <Link href={`/surah/${verse.surahId}`} className="block">
            <p className="quran-text text-2xl md:text-3xl leading-loose mb-3">
              ﴿ {verse.text} ﴾
            </p>
            <p className="text-xs opacity-90">سورة {verse.surahName} - آية {verse.verseNumber}</p>
          </Link>
        ) : (
          <div className="animate-pulse space-y-2">
            <div className="h-6 bg-white/20 rounded w-full" />
            <div className="h-6 bg-white/20 rounded w-3/4" />
          </div>
        )}
      </div>

      <div className="space-y-3">
        {hijri && (
          <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-1">
              <svg className="w-4 h-4 text-[var(--gold)]" fill="currentColor" viewBox="0 0 24 24">
                <path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11z" />
              </svg>
              <span className="text-xs text-[var(--text-muted)]">التاريخ الهجري</span>
            </div>
            <p className="text-2xl font-bold text-[var(--primary-dark)]">
              {hijri.hijri.day} {hijri.hijri.monthName}
            </p>
            <p className="text-xs text-[var(--gold-dark)]">{hijri.hijri.year}هـ • {hijri.hijri.weekday}</p>
            {nextEvent && (
              <div className="mt-3 pt-3 border-t border-[var(--border)]">
                <p className="text-[10px] text-[var(--text-muted)]">المناسبة القادمة:</p>
                <p className="text-sm font-bold text-[var(--primary)]">{nextEvent.event.name}</p>
                <p className="text-xs text-[var(--gold-dark)]">
                  {nextEvent.daysLeft === 0 ? "اليوم" : `بعد ${nextEvent.daysLeft} يوم تقريباً`}
                </p>
              </div>
            )}
          </div>
        )}

        <Link href="/khatma" className="block bg-[var(--card)] border border-[var(--border)] rounded-2xl p-4 hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 text-[var(--gold-dark)]" fill="currentColor" viewBox="0 0 24 24">
                <path d="M13.5.67s.74 2.65.74 4.8c0 2.06-1.35 3.73-3.41 3.73-2.07 0-3.63-1.67-3.63-3.73l.03-.36C5.21 7.51 4 10.62 4 14c0 4.42 3.58 8 8 8s8-3.58 8-8C20 8.61 17.41 3.8 13.5.67z" />
              </svg>
              <span className="text-xs text-[var(--text-muted)]">سلسلتك</span>
            </div>
            <span className="text-2xl font-bold text-[var(--primary-dark)]">{streak}</span>
          </div>
          <p className="text-xs text-[var(--text-muted)] mb-2">قراءت اليوم: {todayCount}/{dailyGoal} صفحة</p>
          <div className="w-full bg-[var(--card-hover)] rounded-full h-1.5 overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${dailyProgress >= 100 ? "bg-[var(--success)]" : "bg-[var(--primary)]"}`}
              style={{ width: `${dailyProgress}%` }}
            />
          </div>
        </Link>
      </div>
    </div>
  );
}
