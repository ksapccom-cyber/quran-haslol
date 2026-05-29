"use client";

export interface KhatmaState {
  startDate: string;
  goalPagesPerDay: number;
  pagesRead: Record<string, number[]>;
  completedKhatmas: number;
}

const KEY = "khatma_v1";
const STREAK_KEY = "reading_streak_v1";

function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function yesterdayOf(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map((x) => parseInt(x));
  const dt = new Date(y, m - 1, d - 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
}

export function getKhatma(): KhatmaState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as KhatmaState;
  } catch { /* silent */ }
  return {
    startDate: today(),
    goalPagesPerDay: 20,
    pagesRead: {},
    completedKhatmas: 0,
  };
}

export function saveKhatma(state: KhatmaState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    window.dispatchEvent(new Event("khatma-changed"));
  } catch { /* silent */ }
}

export function markPageRead(page: number): void {
  const state = getKhatma();
  const t = today();
  const arr = state.pagesRead[t] || [];
  if (!arr.includes(page)) {
    arr.push(page);
    state.pagesRead[t] = arr;
    saveKhatma(state);
    bumpStreak();
  }
}

export function setDailyGoal(pages: number): void {
  const state = getKhatma();
  state.goalPagesPerDay = pages;
  saveKhatma(state);
}

export function getTotalPagesRead(): number {
  const state = getKhatma();
  const all = new Set<number>();
  Object.values(state.pagesRead).forEach((pages) => pages.forEach((p) => all.add(p)));
  return all.size;
}

export function getPagesReadToday(): number {
  const state = getKhatma();
  return (state.pagesRead[today()] || []).length;
}

export function getRecentDays(n = 7): { date: string; count: number }[] {
  const state = getKhatma();
  const out: { date: string; count: number }[] = [];
  let d = today();
  for (let i = 0; i < n; i++) {
    out.push({ date: d, count: (state.pagesRead[d] || []).length });
    d = yesterdayOf(d);
  }
  return out.reverse();
}

export function resetKhatma(): void {
  const state = getKhatma();
  state.completedKhatmas += 1;
  state.pagesRead = {};
  state.startDate = today();
  saveKhatma(state);
}

export interface StreakState {
  current: number;
  longest: number;
  lastDay: string;
  totalDays: number;
}

export function getStreak(): StreakState {
  try {
    const raw = localStorage.getItem(STREAK_KEY);
    if (raw) return JSON.parse(raw) as StreakState;
  } catch { /* silent */ }
  return { current: 0, longest: 0, lastDay: "", totalDays: 0 };
}

export function saveStreak(s: StreakState): void {
  try {
    localStorage.setItem(STREAK_KEY, JSON.stringify(s));
    window.dispatchEvent(new Event("streak-changed"));
  } catch { /* silent */ }
}

export function bumpStreak(): void {
  const s = getStreak();
  const t = today();
  if (s.lastDay === t) return;
  if (s.lastDay === yesterdayOf(t)) {
    s.current += 1;
  } else {
    s.current = 1;
  }
  s.lastDay = t;
  s.totalDays += 1;
  if (s.current > s.longest) s.longest = s.current;
  saveStreak(s);
}

export function refreshStreakStatus(): StreakState {
  const s = getStreak();
  const t = today();
  if (s.lastDay && s.lastDay !== t && s.lastDay !== yesterdayOf(t)) {
    s.current = 0;
    saveStreak(s);
  }
  return s;
}
