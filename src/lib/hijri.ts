"use client";

export interface HijriDate {
  day: number;
  month: number;
  monthName: string;
  year: number;
  weekday: string;
}

export interface HijriResponse {
  hijri: HijriDate;
  gregorian: { day: number; month: number; year: number };
}

const HIJRI_MONTHS = [
  "محرم", "صفر", "ربيع الأول", "ربيع الآخر",
  "جمادى الأولى", "جمادى الآخرة", "رجب", "شعبان",
  "رمضان", "شوال", "ذو القعدة", "ذو الحجة",
];

const CACHE_KEY = "hijri_cache_v1";

export async function fetchHijriToday(): Promise<HijriResponse | null> {
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) {
      const obj = JSON.parse(cached) as { date: string; data: HijriResponse };
      const today = new Date().toDateString();
      if (obj.date === today) return obj.data;
    }
  } catch { /* silent */ }

  try {
    const d = new Date();
    const url = `https://api.aladhan.com/v1/gToH/${d.getDate()}-${d.getMonth() + 1}-${d.getFullYear()}`;
    const res = await fetch(url);
    const json = await res.json();
    const h = json.data.hijri;
    const data: HijriResponse = {
      hijri: {
        day: parseInt(h.day),
        month: parseInt(h.month.number),
        monthName: h.month.ar || HIJRI_MONTHS[parseInt(h.month.number) - 1],
        year: parseInt(h.year),
        weekday: h.weekday.ar,
      },
      gregorian: { day: d.getDate(), month: d.getMonth() + 1, year: d.getFullYear() },
    };
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({ date: d.toDateString(), data }));
    } catch { /* silent */ }
    return data;
  } catch {
    return null;
  }
}

export interface IslamicEvent {
  name: string;
  hijriMonth: number;
  hijriDay: number;
  description?: string;
}

export const islamicEvents: IslamicEvent[] = [
  { name: "بداية شهر رمضان", hijriMonth: 9, hijriDay: 1, description: "أول أيام الصيام" },
  { name: "ليلة القدر (المرجحة)", hijriMonth: 9, hijriDay: 27, description: "ليلة خير من ألف شهر" },
  { name: "عيد الفطر المبارك", hijriMonth: 10, hijriDay: 1, description: "أول أيام شوال" },
  { name: "يوم عرفة", hijriMonth: 12, hijriDay: 9, description: "ركن الحج الأعظم" },
  { name: "عيد الأضحى المبارك", hijriMonth: 12, hijriDay: 10, description: "أول أيام التشريق" },
  { name: "أيام التشريق", hijriMonth: 12, hijriDay: 11 },
  { name: "رأس السنة الهجرية", hijriMonth: 1, hijriDay: 1 },
  { name: "يوم عاشوراء", hijriMonth: 1, hijriDay: 10, description: "صيامه يكفر السنة الماضية" },
  { name: "ليلة النصف من شعبان", hijriMonth: 8, hijriDay: 15 },
  { name: "الإسراء والمعراج (المشهور)", hijriMonth: 7, hijriDay: 27 },
];

export async function getNextEvent(hijriToday: HijriDate): Promise<{ event: IslamicEvent; daysLeft: number } | null> {
  const candidates: { event: IslamicEvent; daysLeft: number }[] = [];

  for (const e of islamicEvents) {
    let daysLeft: number;
    if (e.hijriMonth > hijriToday.month || (e.hijriMonth === hijriToday.month && e.hijriDay >= hijriToday.day)) {
      const monthsBetween = e.hijriMonth - hijriToday.month;
      daysLeft = monthsBetween * 29 + (e.hijriDay - hijriToday.day);
    } else {
      const monthsBetween = (12 - hijriToday.month) + e.hijriMonth;
      daysLeft = monthsBetween * 29 + (e.hijriDay - hijriToday.day);
    }
    if (daysLeft >= 0) {
      candidates.push({ event: e, daysLeft });
    }
  }

  candidates.sort((a, b) => a.daysLeft - b.daysLeft);
  return candidates[0] || null;
}
