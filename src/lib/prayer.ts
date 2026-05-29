"use client";

export interface PrayerTimes {
  Fajr: string;
  Sunrise: string;
  Dhuhr: string;
  Asr: string;
  Sunset: string;
  Maghrib: string;
  Isha: string;
  Imsak: string;
  Midnight: string;
}

export interface PrayerResponse {
  timings: PrayerTimes;
  date: { readable: string; hijri: { date: string; month: { ar: string }; year: string; day: string; weekday: { ar: string } } };
  meta: { latitude: number; longitude: number; timezone: string };
}

export async function fetchPrayerTimes(lat: number, lng: number, method = 4): Promise<PrayerResponse> {
  const date = new Date();
  const d = date.getDate();
  const m = date.getMonth() + 1;
  const y = date.getFullYear();
  const url = `https://api.aladhan.com/v1/timings/${d}-${m}-${y}?latitude=${lat}&longitude=${lng}&method=${method}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("تعذر جلب مواقيت الصلاة");
  const json = await res.json();
  return json.data as PrayerResponse;
}

export async function fetchQiblaDirection(lat: number, lng: number): Promise<{ direction: number; distance: number }> {
  const url = `https://api.aladhan.com/v1/qibla/${lat}/${lng}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("تعذر جلب اتجاه القبلة");
  const json = await res.json();
  return { direction: json.data.direction, distance: 0 };
}

export const calculationMethods = [
  { id: 4, name: "أم القرى (السعودية)" },
  { id: 2, name: "ISNA (أمريكا الشمالية)" },
  { id: 3, name: "رابطة العالم الإسلامي" },
  { id: 5, name: "الهيئة المصرية" },
  { id: 8, name: "الكويت" },
  { id: 9, name: "قطر" },
  { id: 10, name: "سنغافورة" },
  { id: 11, name: "تركيا (Diyanet)" },
  { id: 12, name: "الجزائر" },
  { id: 13, name: "وزارة الشؤون التركية" },
];

export interface PrayerName {
  key: keyof PrayerTimes;
  name: string;
}

export const prayerOrder: PrayerName[] = [
  { key: "Fajr", name: "الفجر" },
  { key: "Sunrise", name: "الشروق" },
  { key: "Dhuhr", name: "الظهر" },
  { key: "Asr", name: "العصر" },
  { key: "Maghrib", name: "المغرب" },
  { key: "Isha", name: "العشاء" },
];

export function nextPrayer(times: PrayerTimes): { key: keyof PrayerTimes; name: string; in: number } | null {
  const now = new Date();
  const nowMins = now.getHours() * 60 + now.getMinutes();
  for (const p of prayerOrder) {
    const [h, m] = times[p.key].split(":").map((x) => parseInt(x));
    if (h * 60 + m > nowMins) {
      return { key: p.key, name: p.name, in: h * 60 + m - nowMins };
    }
  }
  const [h, m] = times.Fajr.split(":").map((x) => parseInt(x));
  return { key: "Fajr", name: "الفجر", in: (24 * 60 - nowMins) + h * 60 + m };
}

export function formatTimeArabic(t: string): string {
  const [h, m] = t.split(":");
  let hh = parseInt(h);
  const ampm = hh >= 12 ? "م" : "ص";
  hh = hh % 12 || 12;
  return `${hh.toString()}:${m} ${ampm}`;
}

export interface AdhanPrefs {
  sound: string;
  silentMode: boolean;
  notifications: boolean;
}

const ADHAN_KEY = "adhan_prefs_v1";

export const adhanVoices = [
  { id: "alafasy", name: "مشاري العفاسي", url: "https://www.islamcan.com/audio/adhan/azan1.mp3" },
  { id: "makkah", name: "أذان مكة المكرمة", url: "https://www.islamcan.com/audio/adhan/azan2.mp3" },
  { id: "madinah", name: "أذان المدينة المنورة", url: "https://www.islamcan.com/audio/adhan/azan3.mp3" },
  { id: "fajr", name: "أذان الفجر", url: "https://www.islamcan.com/audio/adhan/azan-fajr.mp3" },
  { id: "off", name: "بدون أذان", url: "" },
];

export function getAdhanPrefs(): AdhanPrefs {
  try {
    const raw = localStorage.getItem(ADHAN_KEY);
    if (raw) return JSON.parse(raw) as AdhanPrefs;
  } catch {
    /* silent */
  }
  return { sound: "alafasy", silentMode: false, notifications: false };
}

export function saveAdhanPrefs(p: AdhanPrefs): void {
  try {
    localStorage.setItem(ADHAN_KEY, JSON.stringify(p));
    window.dispatchEvent(new Event("adhan-prefs-changed"));
  } catch {
    /* silent */
  }
}
