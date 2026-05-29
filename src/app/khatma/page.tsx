"use client";

import { useEffect, useState } from "react";
import {
  getKhatma,
  getStreak,
  getTotalPagesRead,
  getPagesReadToday,
  getRecentDays,
  setDailyGoal,
  resetKhatma,
  refreshStreakStatus,
  KhatmaState,
  StreakState,
} from "@/lib/khatma";
import Link from "next/link";

export default function KhatmaPage() {
  const [khatma, setKhatma] = useState<KhatmaState | null>(null);
  const [streak, setStreak] = useState<StreakState | null>(null);
  const [total, setTotal] = useState(0);
  const [todayCount, setTodayCount] = useState(0);
  const [recent, setRecent] = useState<{ date: string; count: number }[]>([]);
  const [goalInput, setGoalInput] = useState(20);

  const refresh = () => {
    setKhatma(getKhatma());
    setStreak(refreshStreakStatus());
    setTotal(getTotalPagesRead());
    setTodayCount(getPagesReadToday());
    setRecent(getRecentDays(7));
  };

  useEffect(() => {
    refresh();
    const handler = () => refresh();
    window.addEventListener("khatma-changed", handler);
    window.addEventListener("streak-changed", handler);
    return () => {
      window.removeEventListener("khatma-changed", handler);
      window.removeEventListener("streak-changed", handler);
    };
  }, []);

  useEffect(() => {
    if (khatma) setGoalInput(khatma.goalPagesPerDay);
  }, [khatma]);

  if (!khatma || !streak) return null;

  const progress = Math.min(100, (total / 604) * 100);
  const daysToFinish = khatma.goalPagesPerDay > 0
    ? Math.ceil((604 - total) / khatma.goalPagesPerDay)
    : 0;
  const todayProgress = Math.min(100, (todayCount / khatma.goalPagesPerDay) * 100);
  const maxRecent = Math.max(1, ...recent.map((r) => r.count));

  const handleSetGoal = () => {
    if (goalInput >= 1 && goalInput <= 604) setDailyGoal(goalInput);
  };

  const handleReset = () => {
    if (confirm("هل أنت متأكد من تسجيل ختمة كاملة وبدء ختمة جديدة؟")) {
      resetKhatma();
    }
  };

  const formatDate = (dateStr: string) => {
    const [, m, d] = dateStr.split("-").map((x) => parseInt(x));
    return `${d}/${m}`;
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      <div className="text-center mb-6 fade-in">
        <div className="inline-flex items-center gap-2 bg-[var(--gold-light)] text-[var(--gold-dark)] px-4 py-1 rounded-full text-xs font-medium mb-3">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M21 5c-1.11-.35-2.33-.5-3.5-.5-1.95 0-4.05.4-5.5 1.5-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 20.45 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5 1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1.05.1.05.15.05.25.05.25 0 .5-.25.5-.5V6c-.6-.45-1.25-.75-2-1z" />
          </svg>
          متابعة الختمة
        </div>
        <h1 className="text-3xl font-bold text-[var(--primary-dark)]">ختماتي</h1>
        <p className="text-[var(--text-muted)] text-sm mt-1">تابع تقدمك اليومي في قراءة القرآن الكريم</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <StatCard
          label="السلسلة الحالية"
          value={streak.current}
          suffix="يوم"
          color="from-orange-500 to-red-500"
          icon={
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M13.5.67s.74 2.65.74 4.8c0 2.06-1.35 3.73-3.41 3.73-2.07 0-3.63-1.67-3.63-3.73l.03-.36C5.21 7.51 4 10.62 4 14c0 4.42 3.58 8 8 8s8-3.58 8-8C20 8.61 17.41 3.8 13.5.67z" /></svg>
          }
        />
        <StatCard
          label="أطول سلسلة"
          value={streak.longest}
          suffix="يوم"
          color="from-amber-500 to-yellow-500"
          icon={<svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M7 22V11l5 5 5-5v11h-3v-7l-2 2-2-2v7H7zM12 9c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4z" /></svg>}
        />
        <StatCard
          label="مجموع الصفحات"
          value={total}
          suffix="/604"
          color="from-emerald-500 to-teal-600"
          icon={<svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M21 5c-1.11-.35-2.33-.5-3.5-.5-1.95 0-4.05.4-5.5 1.5-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 20.45 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5 1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1.05.1.05.15.05.25.05.25 0 .5-.25.5-.5V6c-.6-.45-1.25-.75-2-1z" /></svg>}
        />
        <StatCard
          label="الختمات المكتملة"
          value={khatma.completedKhatmas}
          color="from-violet-500 to-purple-600"
          icon={<svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" /></svg>}
        />
      </div>

      <div className="bg-gradient-to-l from-[var(--primary-dark)] to-[var(--primary)] text-white rounded-2xl p-6 mb-6 shadow-lg">
        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
          <h2 className="text-lg font-bold">الختمة الحالية</h2>
          <span className="text-xs bg-white/20 px-3 py-1 rounded-full">
            بدأت في {khatma.startDate}
          </span>
        </div>
        <div className="w-full bg-white/20 rounded-full h-3 overflow-hidden mb-2">
          <div className="h-full bg-[var(--gold)] transition-all duration-500" data-progress={progress} style={{ width: `${progress}%` }} />
        </div>
        <div className="flex items-center justify-between text-sm flex-wrap gap-2">
          <span>{total} من 604 صفحة • {progress.toFixed(1)}%</span>
          {daysToFinish > 0 && total < 604 && (
            <span className="opacity-90">المتبقي: {daysToFinish} يوم بمعدلك الحالي</span>
          )}
        </div>
        <div className="mt-4 flex gap-2 flex-wrap">
          <Link href="/page/1" className="bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg text-sm">
            ابدأ القراءة
          </Link>
          {total >= 604 && (
            <button type="button" onClick={handleReset} className="bg-[var(--gold)] text-[var(--primary-dark)] px-4 py-2 rounded-lg text-sm font-bold">
              تسجيل ختمة مكتملة وبدء جديدة
            </button>
          )}
        </div>
      </div>

      <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-5 mb-6">
        <h3 className="text-lg font-bold text-[var(--primary-dark)] mb-3">هدف اليوم</h3>
        <div className="flex items-center justify-between mb-2 text-sm">
          <span className="text-[var(--foreground)]">قرأت اليوم: <strong>{todayCount}</strong> صفحة</span>
          <span className="text-[var(--text-muted)]">الهدف: {khatma.goalPagesPerDay} صفحة</span>
        </div>
        <div className="w-full bg-[var(--card-hover)] rounded-full h-3 overflow-hidden mb-4">
          <div
            className={`h-full transition-all duration-500 ${todayProgress >= 100 ? "bg-[var(--success)]" : "bg-[var(--primary)]"}`}
            style={{ width: `${todayProgress}%` }}
          />
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="goal" className="text-sm text-[var(--text-muted)] shrink-0">تعديل الهدف اليومي:</label>
          <input
            id="goal"
            type="number"
            min={1}
            max={604}
            value={goalInput}
            onChange={(e) => setGoalInput(parseInt(e.target.value) || 1)}
            className="w-20 px-2 py-1 border border-[var(--border)] rounded text-sm bg-[var(--card)] text-[var(--foreground)]"
          />
          <button type="button" onClick={handleSetGoal} className="px-3 py-1 bg-[var(--primary)] text-white rounded text-xs">حفظ</button>
          <span className="text-xs text-[var(--text-muted)] mr-auto">
            ختمة شهرية = 20 ص/يوم، شهرين = 10 ص/يوم
          </span>
        </div>
      </div>

      <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-5">
        <h3 className="text-lg font-bold text-[var(--primary-dark)] mb-3">آخر 7 أيام</h3>
        <div className="flex items-end justify-between gap-1 h-32">
          {recent.map((r) => {
            const h = (r.count / maxRecent) * 100;
            const isToday = r.date === recent[recent.length - 1].date;
            return (
              <div key={r.date} className="flex-1 flex flex-col items-center gap-1">
                <div className="flex-1 w-full flex items-end">
                  <div
                    className={`w-full rounded-t transition-all duration-500 ${
                      isToday ? "bg-[var(--gold)]" : r.count > 0 ? "bg-[var(--primary)]" : "bg-[var(--card-hover)]"
                    }`}
                    data-bar-height={h}
                    style={{ height: `${Math.max(4, h)}%` }}
                    title={`${r.count} صفحة`}
                  />
                </div>
                <span className="text-[10px] text-[var(--text-muted)]">{formatDate(r.date)}</span>
                <span className="text-[10px] font-bold text-[var(--foreground)]">{r.count}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, suffix, color, icon }: { label: string; value: number; suffix?: string; color: string; icon: React.ReactNode }) {
  return (
    <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-4 overflow-hidden relative">
      <div className={`absolute -top-8 -left-8 w-20 h-20 rounded-full bg-gradient-to-br ${color} opacity-10`} />
      <div className="relative">
        <div className={`inline-flex w-9 h-9 rounded-lg bg-gradient-to-br ${color} text-white items-center justify-center mb-2`}>
          {icon}
        </div>
        <p className="text-xs text-[var(--text-muted)]">{label}</p>
        <p className="text-2xl font-bold text-[var(--primary-dark)]">
          {value.toLocaleString("ar-SA")}
          {suffix && <span className="text-xs font-normal text-[var(--text-muted)]"> {suffix}</span>}
        </p>
      </div>
    </div>
  );
}
