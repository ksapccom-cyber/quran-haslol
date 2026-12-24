"use client";

import { adhanPrayers, PrayerTimes, getPrayerMethod } from "@/lib/prayer";

/**
 * ربط OneSignal Web Push — يصل إشعار الأذان حتى لو أُغلق التطبيق،
 * بشرط: (1) تعبئة NEXT_PUBLIC_ONESIGNAL_APP_ID في متغيرات Vercel البيئية،
 * (2) تثبيت التطبيق على الشاشة الرئيسية في آيفون (iOS 16.4+)، (3) سماح المستخدم بالإشعارات.
 * بلا App ID تكون كل الدوال بلا أثر (no-op) ولا يتعطل التطبيق.
 */

export const ONESIGNAL_APP_ID = process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID || "";

export function isOneSignalConfigured(): boolean {
  return ONESIGNAL_APP_ID.trim().length > 0;
}

/**
 * هل نعمل داخل تطبيق أصلي (Capacitor)؟
 * هذا الفارق هو جوهر عمل الصوت المخصص: دفع الويب لا يدعم صوتاً مخصّصاً إطلاقاً،
 * بينما SDK الأصلي يقبل `ios_sound` و`android_channel_id` بملفات مضمَّنة في التطبيق.
 */
export function isNativeApp(): boolean {
  if (typeof window === "undefined") return false;
  const cap = (window as AnyWindow).Capacitor;
  try {
    return Boolean(cap && typeof cap.isNativePlatform === "function" && cap.isNativePlatform());
  } catch {
    return false;
  }
}

/* eslint-disable @typescript-eslint/no-explicit-any */
type AnyWindow = Window & Record<string, any>;

let initPromise: Promise<void> | null = null;

/** التهيئة على التطبيقات الأصلية عبر الإضافة الرسمية @onesignal/capacitor-plugin */
async function initNativeOneSignal(): Promise<void> {
  try {
    const mod = await import("@onesignal/capacitor-plugin");
    const OS = (mod as { default?: any }).default ?? (mod as any);
    if (!(window as AnyWindow).__quranOneSignalNativeInited) {
      await OS.initialize({ appId: ONESIGNAL_APP_ID });
      (window as AnyWindow).__quranOneSignalNativeInited = true;
    }
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Riyadh";
      await OS.addTags({ tags: { tz, prayer_method: String(getPrayerMethod()), platform: "native" } });
    } catch { /* silent */ }
  } catch {
    /* silent: أي فشل لا يعطّل التطبيق */
  }
}

export function initOneSignal(): Promise<void> {
  if (!isOneSignalConfigured()) return Promise.resolve();
  if (typeof window === "undefined") return Promise.resolve();
  if (initPromise) return initPromise;

  // التطبيق الأصلي: SDK أصلي — لا نحمّل SDK الويب إطلاقاً حتى لا يُسجَّل الجهاز مرتين
  if (isNativeApp()) {
    initPromise = initNativeOneSignal();
    return initPromise;
  }

  initPromise = new Promise<void>((resolve) => {
    const w = window as AnyWindow;
    w.OneSignalDeferred = w.OneSignalDeferred || [];
    w.OneSignalDeferred.push(async function (OneSignal: any) {
      try {
        if (!w.__quranOneSignalInited) {
          await OneSignal.init({
            appId: ONESIGNAL_APP_ID,
            // معرّف سفاري (عام لا سري) — بدونه لا يعمل الإشعار على سفاري ماك
            safari_web_id: "web.onesignal.auto.428d294a-5ce2-44bb-bee0-dec3149a5564",
            // عامل OneSignal في مجلد فرعي حتى لا ينازع عامل PWA الرئيسي على الجذر
            serviceWorkerPath: "push/onesignal/OneSignalSDKWorker.js",
            serviceWorkerParam: { scope: "/push/onesignal/" },
            allowLocalhostAsSecureOrigin: process.env.NODE_ENV !== "production",
            persistNotification: false,
          });
          w.__quranOneSignalInited = true;
        }
        // وسوم مفيدة للاستهداف لاحقاً: المنطقة الزمنية وطريقة الحساب
        try {
          const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Riyadh";
          await OneSignal.User?.addTags({ tz, prayer_method: String(getPrayerMethod()) });
        } catch { /* silent */ }
      } catch {
        /* silent: أي فشل في OneSignal لا يعطّل التطبيق */
      }
      resolve();
    });

    if (!w.__quranOneSignalScriptLoaded) {
      w.__quranOneSignalScriptLoaded = true;
      const script = document.createElement("script");
      script.src = "https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js";
      script.defer = true;
      script.async = true;
      script.addEventListener("error", () => resolve(), { once: true });
      document.head.appendChild(script);
    }
  });
  return initPromise;
}

/** طلب إذن إشعارات OneSignal — يُستدعى من نقرة مستخدم حصراً */
export async function requestOneSignalPermission(): Promise<boolean> {
  if (!isOneSignalConfigured()) return false;
  await initOneSignal();

  if (isNativeApp()) {
    try {
      const mod = await import("@onesignal/capacitor-plugin");
      const OS = (mod as { default?: any }).default ?? (mod as any);
      return Boolean(await OS.Notifications?.requestPermission?.(true));
    } catch {
      return false;
    }
  }

  const w = window as AnyWindow;
  const OS = w.OneSignal;
  if (!OS) return false;
  try {
    if (typeof OS.Notifications?.requestPermission === "function") {
      await OS.Notifications.requestPermission();
    } else if (typeof OS.showNativePrompt === "function") {
      await OS.showNativePrompt();
    }
  } catch {
    /* silent */
  }
  return typeof Notification !== "undefined" && Notification.permission === "granted";
}

export async function getOneSignalPlayerId(): Promise<string | null> {
  if (!isOneSignalConfigured()) return null;
  await initOneSignal();

  // التطبيق الأصلي: معرّف الاشتراك من SDK الأصلي — وهو ما يقبل ios_sound/android_channel_id
  if (isNativeApp()) {
    for (let i = 0; i < 12; i++) {
      try {
        const mod = await import("@onesignal/capacitor-plugin");
        const OS = (mod as { default?: any }).default ?? (mod as any);
        const res = await OS.getPushSubscriptionId?.();
        const id = res?.id ?? res;
        if (id) return String(id);
      } catch { /* silent */ }
      await new Promise((r) => setTimeout(r, 500));
    }
    return null;
  }

  const w = window as AnyWindow;
  const OS = w.OneSignal;
  if (!OS) return null;
  // الاشتراك قد يستغرق لحظات بعد منح الإذن — ننتظر بحد أقصى ~6 ثوانٍ
  for (let i = 0; i < 12; i++) {
    try {
      const id = OS.User?.PushSubscription?.id;
      if (id) return String(id);
    } catch { /* silent */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  return null;
}

/** فرق المنطقة الزمنية بالدقائق عن UTC في لحظة معينة */
function tzOffsetMinutes(timezone: string, date: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
  }).formatToParts(date);
  const get = (t: string) => parseInt(parts.find((x) => x.type === t)?.value || "0", 10);
  const asUTC = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour") % 24, get("minute"), get("second"));
  return Math.round((asUTC - date.getTime()) / 60000);
}

/** تحويل «YYYY-MM-DD + HH:MM» في منطقة زمنية إلى ISO عالمي UTC لإرسال OneSignal المُجدوَل */
export function zonedTimeToUTCISO(dateKey: string, hhmm: string, timezone: string): string {
  const [y, mo, d] = dateKey.split("-").map((x) => parseInt(x, 10));
  const [hh, mm] = hhmm.split(":").map((x) => parseInt((x.trim().split(/\s+/)[0] || "0").replace(/[^0-9]/g, ""), 10) || 0);
  let guess = Date.UTC(y, mo - 1, d, hh, mm);
  // تصحيحان متتاليان لإزالة فرق المنطقة بدقة (مع مراعاة التوقيت الصيفي)
  for (let i = 0; i < 2; i++) {
    const off = tzOffsetMinutes(timezone, new Date(guess));
    guess = Date.UTC(y, mo - 1, d, hh, mm) - off * 60000;
  }
  return new Date(guess).toISOString();
}

export interface ScheduleResult {
  scheduled: number;
  reason?: string;
}

/**
 * جدولة إشعارات أذان اليوم عبر خادمنا إلى OneSignal (تصل حتى لو أُغلق التطبيق).
 * تُمنع التكرارات محلياً ببصمة (اليوم+الطريقة+المواقيت).
 */
export async function scheduleTodayPushes(
  timings: PrayerTimes,
  timezone: string,
  method: number
): Promise<ScheduleResult> {
  if (!isOneSignalConfigured()) return { scheduled: 0, reason: "not-configured" };
  const playerId = await getOneSignalPlayerId();
  if (!playerId) return { scheduled: 0, reason: "no-subscription" };

  let dateKey: string;
  try {
    dateKey = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  } catch {
    const now = new Date();
    const p = (n: number) => n.toString().padStart(2, "0");
    dateKey = `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
  }

  const fingerprint = [dateKey, method, timezone, ...adhanPrayers.map((p) => timings[p.key])].join("|");
  try {
    if (localStorage.getItem("onesignal_adhan_sched_v1") === fingerprint) {
      return { scheduled: 0, reason: "already-scheduled" };
    }
  } catch { /* silent */ }

  const nowMs = Date.now();
  const items = adhanPrayers
    .map((p) => {
      const raw = timings[p.key];
      const hhmm = raw.split(":").map((x) => (x.trim().split(/\s+/)[0] || "00").replace(/[^0-9]/g, "").padStart(2, "0").slice(0, 2)).join(":");
      const at = zonedTimeToUTCISO(dateKey, hhmm, timezone);
      return { name: p.name, key: p.key, at };
    })
    .filter((i) => {
      const t = new Date(i.at).getTime();
      return t > nowMs + 30000 && t < nowMs + 25 * 3600 * 1000;
    });

  if (items.length === 0) return { scheduled: 0, reason: "no-future-prayers" };

  try {
    const res = await fetch("/api/adhan-schedule", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ playerId, items }),
    });
    const json = (await res.json().catch(() => ({}))) as { scheduled?: number; configured?: boolean };
    if (res.status === 503 || json.configured === false) return { scheduled: 0, reason: "server-not-configured" };
    if (!res.ok) return { scheduled: 0, reason: "server-error" };
    try {
      localStorage.setItem("onesignal_adhan_sched_v1", fingerprint);
    } catch { /* silent */ }
    return { scheduled: json.scheduled ?? items.length };
  } catch {
    return { scheduled: 0, reason: "network-error" };
  }
}
