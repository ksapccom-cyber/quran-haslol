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
  // no-store: بلا هذا قد يقدّم Service Worker مواقيت يوم أمس من الكاش فيؤذَّن بوقت خاطئ
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error("تعذر جلب مواقيت الصلاة");
  const json = await res.json();
  return json.data as PrayerResponse;
}

const METHOD_KEY = "prayer_method_v1";

/** طريقة الحساب المختارة (تُستخدم في صفحة المواقيت والمحرك التلقائي العام معاً) */
export function getPrayerMethod(): number {
  try {
    const m = parseInt(localStorage.getItem(METHOD_KEY) || "");
    return Number.isNaN(m) ? 4 : m;
  } catch {
    return 4;
  }
}

export function savePrayerMethod(m: number): void {
  try {
    localStorage.setItem(METHOD_KEY, String(m));
  } catch {
    /* silent */
  }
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
  // API قد تعيد الدقائق بصيغة "12 (+03)" — نأخذ أول كلمة ثم الرقم فقط
  const mm = ((m || "00").trim().split(/\s+/)[0] || "00").replace(/[^0-9]/g, "").padStart(2, "0").slice(0, 2);
  const ampm = hh >= 12 ? "م" : "ص";
  hh = hh % 12 || 12;
  return `${hh.toString()}:${mm} ${ampm}`;
}

/** الصلوات الخمس التي يُؤذَّن لها (الشروق ليس له أذان) */
export const adhanPrayers: PrayerName[] = prayerOrder.filter((p) => p.key !== "Sunrise");

/**
 * الصلاة التي دخل وقتها الآن (نفس الدقيقة HH:MM) — للأذان التلقائي.
 * ملاحظة: nextPrayer().in لن تكون 0 أبداً لأنها تحسب فرقاً أكبر من الصفر دائماً.
 */
export function prayerDueNow(times: PrayerTimes, now: Date = new Date()): PrayerName | null {
  const hh = now.getHours().toString().padStart(2, "0");
  const mm = now.getMinutes().toString().padStart(2, "0");
  for (const p of adhanPrayers) {
    const t = times[p.key];
    if (!t) continue;
    // الصيغة قد تكون "12:15 (+03)" — خذ أول كلمة من كل جزء ثم رقميه فقط
    const [th, tm] = t.split(":").map((x) => (x.trim().split(/\s+/)[0] || "").replace(/[^0-9]/g, "").padStart(2, "0").slice(0, 2));
    if (`${th}:${tm}` === `${hh}:${mm}`) return p;
  }
  return null;
}

/** دقائق منتصف اليوم لوقت صلاة من صيغة API مثل "12:15 (+03)" */
export function timingToMinutes(t: string): number {
  const [h, m] = t.split(":").map((x) => parseInt((x.trim().split(/\s+/)[0] || "0").replace(/[^0-9]/g, ""), 10) || 0);
  return h * 60 + m;
}

export interface TzNow {
  /** تاريخ اليوم بالصيغة YYYY-MM-DD في المنطقة الزمنية المعطاة */
  dateKey: string;
  /** الدقائق من منتصف الليل في تلك المنطقة */
  minutes: number;
}

/** الوقت الحالي محسوباً داخل منطقة زمنية معينة (مواقيت الموقع قد تختلف عن منطقة الجهاز) */
export function nowInTimezone(timezone?: string): TzNow {
  const now = new Date();
  if (!timezone) {
    const p = (n: number) => n.toString().padStart(2, "0");
    return {
      dateKey: `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`,
      minutes: now.getHours() * 60 + now.getMinutes(),
    };
  }
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(now);
    const get = (type: string) => parts.find((x) => x.type === type)?.value || "0";
    const hour = parseInt(get("hour"), 10) % 24;
    return {
      dateKey: `${get("year")}-${get("month")}-${get("day")}`,
      minutes: hour * 60 + parseInt(get("minute"), 10),
    };
  } catch {
    const p = (n: number) => n.toString().padStart(2, "0");
    return {
      dateKey: `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`,
      minutes: now.getHours() * 60 + now.getMinutes(),
    };
  }
}

/**
 * الصلاة المستحقة الآن مع نافذة سماح: آخر صلاة دخل وقتها منذ أقل من `windowMinutes`.
 * النافذة ضرورية لأن مؤقتات آيفون تُعلَّق عند قفل الشاشة/تبديل التطبيق فتُفوَّت الدقيقة الصارمة.
 */
export function duePrayerWindow(times: PrayerTimes, timezone?: string, windowMinutes = 15): PrayerName | null {
  const nowMins = nowInTimezone(timezone).minutes;
  let best: PrayerName | null = null;
  let bestDiff = Infinity;
  for (const p of adhanPrayers) {
    const t = times[p.key];
    if (!t) continue;
    const diff = nowMins - timingToMinutes(t);
    if (diff >= 0 && diff < windowMinutes && diff < bestDiff) {
      best = p;
      bestDiff = diff;
    }
  }
  return best;
}

export interface AdhanPrefs {
  sound: string;
  silentMode: boolean;
  notifications: boolean;
}

const ADHAN_KEY = "adhan_prefs_v1";

// روابط مُتحقق منها (HTTP 200) من IslamCan. أُزيل "أذان الفجر" القديم: رابطه azan-fajr.mp3 يعيد 404.
export const adhanVoices = [
  { id: "alafasy", name: "مشاري العفاسي", url: "https://www.islamcan.com/audio/adhan/azan1.mp3" },
  { id: "makkah", name: "أذان مكة المكرمة", url: "https://www.islamcan.com/audio/adhan/azan2.mp3" },
  { id: "madinah", name: "أذان المدينة المنورة", url: "https://www.islamcan.com/audio/adhan/azan3.mp3" },
  { id: "voice4", name: "أذان — صوت ٤", url: "https://www.islamcan.com/audio/adhan/azan4.mp3" },
  { id: "voice5", name: "أذان — صوت ٥", url: "https://www.islamcan.com/audio/adhan/azan5.mp3" },
  { id: "voice6", name: "أذان — صوت ٦", url: "https://www.islamcan.com/audio/adhan/azan6.mp3" },
  { id: "off", name: "بدون أذان", url: "" },
];

export function getAdhanPrefs(): AdhanPrefs {
  try {
    const raw = localStorage.getItem(ADHAN_KEY);
    if (raw) {
      const p = JSON.parse(raw) as AdhanPrefs;
      // أذان الفجر القديم رابطه مكسور (404) — نرجع للافتراضي
      if (!adhanVoices.some((v) => v.id === p.sound)) p.sound = "alafasy";
      return p;
    }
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
