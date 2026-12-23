"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import {
  fetchPrayerTimes,
  PrayerResponse,
  duePrayerWindow,
  nowInTimezone,
  adhanVoices,
  adhanPrayers,
  getAdhanPrefs,
  getPrayerMethod,
  AdhanPrefs,
} from "@/lib/prayer";
import { resolveLocation } from "@/lib/location";
import { isOneSignalConfigured, scheduleTodayPushes } from "@/lib/onesignal";

/**
 * الأذان التلقائي العام: يعمل في كل صفحات التطبيق ما دام مفتوحاً في المقدمة.
 * - نافذة سماح 15 دقيقة بعد دخول الوقت (مؤقتات آيفون تُعلَّق عند قفل الشاشة فتفوت الدقيقة الصارمة).
 * - المقارنة داخل المنطقة الزمنية لموقع المواقيت لا منطقة الجهاز.
 * - قفل استيقاظ الشاشة (Wake Lock) يمنع تعليق المؤقتات أثناء فتح التطبيق حيث يدعمه المتصفح.
 * - على آيفون قد يُمنع التشغيل التلقائي فيظهر زر «تشغيل الأذان» بالنقر (إيماءة مستخدم).
 * - إشعارات OneSignal المُجدولة (طبقة الخادم) تصل حتى لو أُغلق التطبيق — انظر lib/onesignal.ts.
 */
export default function AdhanAuto() {
  const [prefs, setPrefs] = useState<AdhanPrefs>({ sound: "alafasy", silentMode: false, notifications: false });
  const [ringing, setRinging] = useState<string | null>(null);
  const [needsTap, setNeedsTap] = useState(false);
  const timingsRef = useRef<PrayerResponse["timings"] | null>(null);
  const timezoneRef = useRef<string | undefined>(undefined);
  const fetchedForRef = useRef<string>("");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const getAudio = useCallback(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.preload = "auto";
    }
    return audioRef.current;
  }, []);

  const playAdhan = useCallback(
    (voiceUrl: string) => {
      const a = getAudio();
      a.src = voiceUrl;
      a.currentTime = 0;
      a.onended = () => {
        setRinging(null);
        setNeedsTap(false);
      };
      a.play().catch(() => {
        setNeedsTap(true);
      });
    },
    [getAudio]
  );

  const stopAdhan = useCallback(() => {
    const a = audioRef.current;
    if (a) {
      a.pause();
      a.currentTime = 0;
    }
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    setRinging(null);
    setNeedsTap(false);
  }, []);

  useEffect(() => {
    setPrefs(getAdhanPrefs());
    const onPrefs = () => setPrefs(getAdhanPrefs());
    window.addEventListener("adhan-prefs-changed", onPrefs);
    window.addEventListener("storage", onPrefs);
    return () => {
      window.removeEventListener("adhan-prefs-changed", onPrefs);
      window.removeEventListener("storage", onPrefs);
    };
  }, []);

  // فتح صوت المؤذن المختار مسبقاً + فكّ حظر آيفون عند أول لمسة في أي مكان
  useEffect(() => {
    const voice = adhanVoices.find((v) => v.id === prefs.sound);
    if (voice?.url) {
      const a = getAudio();
      if (a.src !== new URL(voice.url).href) {
        a.src = voice.url;
        a.load();
      }
    }
    const unlock = () => {
      try {
        getAudio().load();
      } catch { /* silent */ }
    };
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => window.removeEventListener("pointerdown", unlock);
  }, [prefs.sound, getAudio]);

  // قفل استيقاظ الشاشة: يمنع قفل الشاشة/تعليق المؤقتات ما دام التطبيق ظاهراً (آيفون 16.4+ وأندرويد)
  useEffect(() => {
    const nav = navigator as Navigator & { wakeLock?: { request: (t: string) => Promise<{ release: () => Promise<void> }> } };
    if (!nav.wakeLock) return;
    let cancelled = false;
    const acquire = async () => {
      if (cancelled || document.visibilityState !== "visible") return;
      try {
        wakeLockRef.current = await nav.wakeLock!.request("screen");
      } catch { /* غير مدعوم/مرفوض: بلا أثر */ }
    };
    acquire();
    const onVis = () => {
      if (document.visibilityState === "visible") acquire();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVis);
      wakeLockRef.current?.release().catch(() => {});
      wakeLockRef.current = null;
    };
  }, []);

  // فتح التطبيق من إشعار أذان (?adhan=Fajr) → يُسمَع الأذان كاملاً فوراً مهما كان الوقت.
  // هذا يجعل الضغط على الإشعار دائماً يُطلق الأذان، لا يعتمد على نافذة الـ15 دقيقة.
  useEffect(() => {
    let params: URLSearchParams;
    try {
      params = new URLSearchParams(window.location.search);
    } catch {
      return;
    }
    const from = params.get("adhan");
    if (!from) return;
    // نزيل المعامل حتى لا يتكرر عند تحديث الصفحة
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete("adhan");
      window.history.replaceState({}, "", url.pathname + url.search + url.hash);
    } catch { /* silent */ }

    const p = getAdhanPrefs();
    setPrefs(p);
    if (p.silentMode || p.sound === "off") return;
    const voice = adhanVoices.find((v) => v.id === p.sound);
    if (!voice?.url) return;
    const named = adhanPrayers.find((x) => x.key === from);
    setRinging(named?.name || "الصلاة");
    setNeedsTap(false);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => setRinging(null), 15 * 60 * 1000);
    playAdhan(voice.url);
  }, [playAdhan]);

  // تحميل المواقيت (مع التحديث عند تغيّر اليوم أو حفظ موقع جديد في صفحة المواقيت)
  useEffect(() => {
    let cancelled = false;
    let attempt = 0;
    const load = async (force = false) => {
      const todayKey = nowInTimezone(timezoneRef.current).dateKey;
      if (!force && fetchedForRef.current === todayKey && timingsRef.current) return;
      try {
        // موقع محفوظ، وإلا يُحدد عبر عدة مزوّدي IP ويُحفَظ (سابقاً كان فشل المزوّد
        // الوحيد يُلغي الأذان كلياً بلا أي أثر)
        const loc = await resolveLocation();
        if (!loc || cancelled) return;
        const res = await fetchPrayerTimes(loc.latitude, loc.longitude, getPrayerMethod());
        if (cancelled) return;
        timingsRef.current = res.timings;
        timezoneRef.current = res.meta?.timezone;
        fetchedForRef.current = nowInTimezone(timezoneRef.current).dateKey;
        attempt = 0;
        // جدولة إشعارات أذان اليوم في OneSignal بلا اعتماد على فتح صفحة المواقيت
        if (isOneSignalConfigured() && getAdhanPrefs().notifications) {
          scheduleTodayPushes(res.timings, res.meta?.timezone || "UTC", getPrayerMethod()).catch(() => { /* silent */ });
        }
      } catch {
        // فشل (شبكة/خدمة): إعادة محاولة سريعة حتى لا يمرّ وقت الصلاة بلا مواقيت
        attempt++;
        if (!cancelled && attempt < 6) setTimeout(() => load(true), 2000 * attempt);
      }
    };
    load(true);
    const onFocus = () => load(false);
    const onLoc = () => load(true);
    window.addEventListener("focus", onFocus);
    window.addEventListener("adhan-location-changed", onLoc);
    // كل 20 ثانية: أسرع من دقيقة حتى لا تُفوَّت نافذة الأذان قصيرة المدى
    const iv = setInterval(() => load(false), 20_000);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("adhan-location-changed", onLoc);
      clearInterval(iv);
    };
  }, []);

  // فحص دخول الوقت كل ثانية بنافذة سماح 15 دقيقة (لا الدقيقة الصارمة)
  useEffect(() => {
    const iv = setInterval(async () => {
      const timings = timingsRef.current;
      if (!timings) return;
      const due = duePrayerWindow(timings, timezoneRef.current, 15);
      if (!due) return;
      const triggerKey = `adhan_triggered_${nowInTimezone(timezoneRef.current).dateKey}_${due.key}`;
      try {
        if (localStorage.getItem(triggerKey)) return;
        localStorage.setItem(triggerKey, "1");
      } catch {
        return;
      }
      const p = getAdhanPrefs();
      setPrefs(p);
      setRinging(due.name);
      setNeedsTap(false);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      hideTimerRef.current = setTimeout(() => setRinging(null), 15 * 60 * 1000);
      // إشعار محلي. مهم جداً: على iOS المثبَّت `new Notification()` يرمي
      // "Illegal constructor"، وكان الرمي يوقف الدالة قبل تشغيل الأذان فيبقى كل شيء صامتاً.
      // لذلك نُجرِّب أولاً عبر عامل الخدمة، ثم البناء المباشر، وكله داخل try/catch.
      if (p.notifications && "Notification" in window && Notification.permission === "granted") {
        const payload = { body: `حان الآن وقت صلاة ${due.name} — الله أكبر`, tag: `adhan_${due.key}`, requireInteraction: false };
        try {
          const reg = await navigator.serviceWorker?.getRegistration();
          if (reg) {
            await reg.showNotification("حان وقت الصلاة", payload);
          } else {
            new Notification("حان وقت الصلاة", payload);
          }
        } catch {
          try {
            new Notification("حان وقت الصلاة", payload);
          } catch {
            /* لا يمكن إصدار إشعار: لا نمنع الأذان الصوتي */
          }
        }
      }
      if (p.silentMode || p.sound === "off") return;
      const voice = adhanVoices.find((v) => v.id === p.sound);
      if (voice?.url) playAdhan(voice.url);
    }, 1000);
    return () => clearInterval(iv);
  }, [playAdhan]);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, []);

  if (!ringing) return null;

  const voice = adhanVoices.find((v) => v.id === prefs.sound);

  return (
    <div
      className="fixed left-4 right-4 max-w-md mx-auto bg-[var(--primary)] text-white rounded-2xl p-4 shadow-2xl flex items-center justify-between gap-3 z-[60] fade-in"
      style={{ bottom: "calc(1rem + env(safe-area-inset-bottom))" }}
      role="alert"
    >
      <div>
        <p className="font-bold">حان الآن وقت صلاة {ringing}</p>
        <p className="text-xs opacity-90">الله أكبر... الله أكبر</p>
        {needsTap && <p className="text-[11px] opacity-80 mt-0.5">اضغط «تشغيل الأذان» لسماع الأذان</p>}
      </div>
      <div className="flex gap-2 shrink-0">
        {needsTap && voice?.url && (
          <button
            type="button"
            onClick={() => {
              setNeedsTap(false);
              playAdhan(voice.url);
            }}
            className="bg-white text-[var(--primary-dark)] px-3 py-2 rounded-lg text-sm font-bold"
          >
            تشغيل الأذان
          </button>
        )}
        <button
          type="button"
          onClick={stopAdhan}
          className="bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg text-sm"
        >
          إيقاف
        </button>
      </div>
    </div>
  );
}
