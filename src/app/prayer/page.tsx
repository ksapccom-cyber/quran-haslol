"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import {
  fetchPrayerTimes,
  PrayerResponse,
  prayerOrder,
  nextPrayer,
  formatTimeArabic,
  calculationMethods,
  adhanVoices,
  getAdhanPrefs,
  saveAdhanPrefs,
  AdhanPrefs,
  getPrayerMethod,
  savePrayerMethod,
} from "@/lib/prayer";
import { isOneSignalConfigured, requestOneSignalPermission, scheduleTodayPushes } from "@/lib/onesignal";
import { detectLocation, UserLocation, saveLocation, clearLocation } from "@/lib/location";
import { adhanBenefits } from "@/data/benefits";

export default function PrayerPage() {
  const [loc, setLoc] = useState<UserLocation | null>(null);
  const [data, setData] = useState<PrayerResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [method, setMethod] = useState(4);
  const [now, setNow] = useState(new Date());
  const [prefs, setPrefs] = useState<AdhanPrefs>({ sound: "alafasy", silentMode: false, notifications: false });
  const [showSettings, setShowSettings] = useState(false);
  const [showManualEntry, setShowManualEntry] = useState(false);
  const [cityInput, setCityInput] = useState("");
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [testing, setTesting] = useState(false);
  const adhanRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    setPrefs(getAdhanPrefs());
    setMethod(getPrayerMethod());
  }, []);

  // جدولة إشعارات أذان اليوم في OneSignal (تصل حتى لو أُغلق التطبيق) — بلا تكرار داخلياً
  useEffect(() => {
    if (!data || !prefs.notifications) return;
    scheduleTodayPushes(data.timings, data.meta.timezone, method).catch(() => { /* silent */ });
  }, [data, prefs.notifications, method]);

  const loadData = useCallback(async (location: UserLocation, m: number) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchPrayerTimes(location.latitude, location.longitude, m);
      setData(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطأ");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    detectLocation()
      .then((l) => {
        setLoc(l);
        loadData(l, method);
      })
      .catch((e) => {
        setError(e instanceof Error ? e.message : "تعذر تحديد الموقع");
        setLoading(false);
      });
  }, [loadData, method]);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // الأذان التلقائي العام يعمل الآن في كل الصفحات عبر مكوّن AdhanAuto في التخطيط
  // (كان هنا شرط next.in === 0 لا يتحقق أبداً فلا يؤذَّن إطلاقاً). هنا زر التجربة فقط.

  // Reuse a single audio element so that once it is "unlocked" by a user
  // gesture (the test button), later automatic playback at prayer time is
  // allowed by the browser's autoplay policy.
  const getAudioEl = () => {
    if (!adhanRef.current) {
      adhanRef.current = new Audio();
      adhanRef.current.preload = "auto";
    }
    return adhanRef.current;
  };

  // Plays the selected adhan immediately on a user tap. This both lets the user
  // hear it and unlocks autoplay for the rest of the session.
  const testAdhan = () => {
    const a = getAudioEl();
    if (testing) {
      a.pause();
      a.currentTime = 0;
      setTesting(false);
      return;
    }
    const voice = adhanVoices.find((v) => v.id === prefs.sound);
    if (!voice || !voice.url) {
      setError("اختر صوت مؤذن أولاً (الإعداد الحالي: بدون أذان)");
      return;
    }
    a.src = voice.url;
    a.currentTime = 0;
    a.onended = () => setTesting(false);
    a.play()
      .then(() => {
        setAudioUnlocked(true);
        setTesting(true);
        setError("");
      })
      .catch(() => setError("تعذر تشغيل الصوت في المتصفح"));
  };

  const handleRelocate = async () => {
    clearLocation();
    setLoading(true);
    try {
      const l = await detectLocation();
      setLoc(l);
      loadData(l, method);
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر تحديد الموقع");
      setLoading(false);
    }
  };

  const handleManualCitySearch = async () => {
    if (!cityInput.trim()) return;
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(cityInput)}&format=json&limit=1&accept-language=ar`
      );
      const json = await res.json();
      if (json.length === 0) {
        setError("لم يتم العثور على المدينة");
        return;
      }
      const l: UserLocation = {
        latitude: parseFloat(json[0].lat),
        longitude: parseFloat(json[0].lon),
        city: cityInput,
        country: "",
      };
      saveLocation(l);
      setLoc(l);
      setShowManualEntry(false);
      setCityInput("");
      loadData(l, method);
    } catch {
      setError("تعذر البحث عن المدينة");
    }
  };

  const updatePrefs = (p: Partial<AdhanPrefs>) => {
    const next = { ...prefs, ...p };
    setPrefs(next);
    saveAdhanPrefs(next);
  };

  const requestNotifications = async () => {
    // أولوية OneSignal (يصل حتى لو أُغلق التطبيق)، وإلا إذن إشعارات المتصفح المحلي
    if (isOneSignalConfigured()) {
      const granted = await requestOneSignalPermission();
      updatePrefs({ notifications: granted });
      if (granted && data) {
        scheduleTodayPushes(data.timings, data.meta.timezone, method).catch(() => { /* silent */ });
      }
      return;
    }
    if (!("Notification" in window)) return;
    const perm = await Notification.requestPermission();
    updatePrefs({ notifications: perm === "granted" });
  };

  const next = data ? nextPrayer(data.timings) : null;
  const hh = (n: number) => n.toString().padStart(2, "0");
  const formatRemaining = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h} س ${m} د` : `${m} د`;
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      <div className="text-center mb-6 fade-in">
        <div className="inline-flex items-center gap-2 bg-[var(--gold-light)] text-[var(--gold-dark)] px-4 py-1 rounded-full text-xs font-medium mb-3">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z" />
          </svg>
          مواقيت الصلاة
        </div>
        <h1 className="text-3xl font-bold text-[var(--primary-dark)]">مواعيد الصلاة</h1>
        {loc && (
          <p className="text-[var(--text-muted)] text-sm mt-1">
            {loc.city || "موقع غير معروف"}{loc.country ? ` • ${loc.country}` : ""}
          </p>
        )}
        {data && (
          <p className="text-xs text-[var(--gold-dark)] mt-1">
            {data.date.hijri.weekday.ar} {data.date.hijri.day} {data.date.hijri.month.ar} {data.date.hijri.year}هـ
          </p>
        )}
      </div>

      {error && (
        <div className="bg-[var(--danger)]/10 text-[var(--danger)] p-3 rounded-xl text-sm mb-4 text-center">{error}</div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
        <button
          type="button"
          onClick={handleRelocate}
          className="px-4 py-2 bg-[var(--card)] border border-[var(--border)] rounded-lg text-sm hover:bg-[var(--card-hover)] inline-flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 010-5 2.5 2.5 0 010 5z" />
          </svg>
          تحديد موقعي الآن
        </button>
        <button
          type="button"
          onClick={() => setShowManualEntry(!showManualEntry)}
          className="px-4 py-2 bg-[var(--card)] border border-[var(--border)] rounded-lg text-sm hover:bg-[var(--card-hover)]"
        >
          إدخال يدوي
        </button>
        <button
          type="button"
          onClick={() => setShowSettings(!showSettings)}
          className="px-4 py-2 bg-[var(--card)] border border-[var(--border)] rounded-lg text-sm hover:bg-[var(--card-hover)] inline-flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 00.12-.61l-1.92-3.32a.488.488 0 00-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 00-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 00-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z" />
          </svg>
          الإعدادات
        </button>
      </div>

      {showManualEntry && (
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 mb-4 flex gap-2 flex-wrap">
          <input
            type="text"
            placeholder="اكتب اسم المدينة بالإنجليزية أو العربية..."
            value={cityInput}
            onChange={(e) => setCityInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleManualCitySearch()}
            className="flex-1 px-3 py-2 border border-[var(--border)] rounded-lg text-sm bg-[var(--card)] text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
          />
          <button type="button" onClick={handleManualCitySearch} className="px-4 py-2 bg-[var(--primary)] text-white rounded-lg text-sm">
            بحث
          </button>
        </div>
      )}

      {showSettings && (
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-4 mb-4 space-y-4">
          <div>
            <label htmlFor="method" className="text-sm font-medium text-[var(--foreground)] block mb-2">طريقة الحساب:</label>
            <select
              id="method"
              value={method}
              onChange={(e) => {
                const m = parseInt(e.target.value);
                setMethod(m);
                savePrayerMethod(m);
                if (loc) loadData(loc, m);
              }}
              className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm bg-[var(--card)] text-[var(--foreground)]"
            >
              {calculationMethods.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="adhan" className="text-sm font-medium text-[var(--foreground)] block mb-2">صوت المؤذن:</label>
            <select
              id="adhan"
              value={prefs.sound}
              onChange={(e) => updatePrefs({ sound: e.target.value })}
              className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm bg-[var(--card)] text-[var(--foreground)]"
            >
              {adhanVoices.map((v) => (
                <option key={v.id} value={v.id}>{v.name}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={testAdhan}
              className="px-4 py-2 bg-[var(--primary)] text-white rounded-lg text-sm inline-flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                {testing ? (
                  <path d="M6 6h12v12H6z" />
                ) : (
                  <path d="M8 5v14l11-7z" />
                )}
              </svg>
              {testing ? "إيقاف التجربة" : "تجربة الأذان وتفعيل الصوت"}
            </button>
            {audioUnlocked && (
              <span className="text-xs text-[var(--success)] font-medium">تم تفعيل الصوت، سيؤذّن تلقائياً في وقته</span>
            )}
          </div>
          <div className="text-xs text-[var(--text-muted)] bg-[var(--card-hover)] p-2 rounded leading-relaxed">
            الأذان التلقائي يعمل في <strong>جميع صفحات التطبيق</strong> بصوت المؤذن المختار أعلاه عند دخول وقت كل صلاة (الفجر والظهر والعصر والمغرب والعشاء)، ما دام التطبيق مفتوحاً في المقدمة — وأبقِ الشاشة مضيئة حتى سماع الأذان. على آيفون قد يطلب المتصفح نقرة لتشغيل الصوت أول مرة — اضغط «تجربة الأذان» مرة واحدة، أو زر «تشغيل الأذان» في شريط التنبيه.
            {isOneSignalConfigured() ? (
              <span className="block mt-1">إشعارات OneSignal مفعّلة: ستصلك إشعارات دخول وقت الصلاة حتى لو أُغلق التطبيق (على آيفون يلزم تثبيت التطبيق على الشاشة الرئيسية أولاً ثم السماح بالإشعارات).</span>
            ) : (
              <span className="block mt-1">لتصلك الإشعارات حتى لو أُغلق التطبيق يلزم ربط OneSignal (مفتاح التطبيق في إعدادات النشر) — حتى يُربط، الإشعارات والسماح أعلاه يعملان ما دام التطبيق مفتوحاً.</span>
            )}
          </div>
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={prefs.silentMode}
              onChange={(e) => updatePrefs({ silentMode: e.target.checked })}
              className="w-4 h-4 accent-[var(--primary)]"
            />
            <span className="text-[var(--foreground)]">الوضع الصامت أثناء الصلاة (يكتم صوت التطبيق فقط)</span>
          </label>
          <div className="text-xs text-[var(--text-muted)] bg-[var(--card-hover)] p-2 rounded">
            ملاحظة: المتصفح لا يستطيع كتم صوت الجوال كاملاً لقيود الأمان. الوضع الصامت يكتم صوت التطبيق فقط.
          </div>
          <button
            type="button"
            onClick={requestNotifications}
            className={`w-full py-2 rounded-lg text-sm font-medium ${
              prefs.notifications
                ? "bg-[var(--success)]/20 text-[var(--success)]"
                : "bg-[var(--primary)] text-white"
            }`}
          >
            {prefs.notifications ? "التنبيهات مفعلة" : "تفعيل تنبيهات الصلاة"}
          </button>
        </div>
      )}

      {loading && (
        <div className="text-center py-16">
          <div className="animate-spin w-10 h-10 border-4 border-[var(--primary)] border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-[var(--text-muted)]">جاري تحديد الموقع وجلب المواقيت...</p>
        </div>
      )}

      {!loading && data && next && (
        <>
          <div className="bg-gradient-to-l from-[var(--primary-dark)] to-[var(--primary)] text-white rounded-2xl p-6 mb-6 text-center shadow-lg">
            <p className="text-sm opacity-90 mb-2">الصلاة القادمة</p>
            <h2 className="text-4xl font-bold mb-2">{next.name}</h2>
            <p className="text-2xl font-mono">{formatTimeArabic(data.timings[next.key])}</p>
            <p className="text-sm opacity-90 mt-3">بعد {formatRemaining(next.in)}</p>
            <p className="text-xs opacity-80 mt-2 font-mono">
              {hh(now.getHours())}:{hh(now.getMinutes())}:{hh(now.getSeconds())}
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {prayerOrder.map((p) => {
              const isNext = next.key === p.key;
              return (
                <div
                  key={p.key}
                  className={`p-4 rounded-2xl border transition-all ${
                    isNext
                      ? "bg-[var(--gold-light)] border-[var(--gold)] shadow-md scale-[1.02]"
                      : "bg-[var(--card)] border-[var(--border)]"
                  }`}
                >
                  <p className={`text-sm font-medium mb-1 ${isNext ? "text-[var(--gold-dark)]" : "text-[var(--text-muted)]"}`}>
                    {p.name}
                  </p>
                  <p className={`text-2xl font-bold ${isNext ? "text-[var(--primary-dark)]" : "text-[var(--foreground)]"}`}>
                    {formatTimeArabic(data.timings[p.key])}
                  </p>
                </div>
              );
            })}
          </div>
        </>
      )}

      <section className="mt-10">
        <h2 className="text-2xl font-bold text-[var(--primary-dark)] mb-4 text-center">فوائد الأذان والصلاة في وقتها</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {adhanBenefits.map((b) => (
            <article key={b.title} className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-4">
              <h3 className="font-bold text-[var(--primary-dark)] mb-1.5">{b.title}</h3>
              <p className="text-sm text-[var(--foreground)] leading-relaxed mb-2">{b.text}</p>
              <p className="text-[11px] text-[var(--gold-dark)] font-medium">{b.source}</p>
            </article>
          ))}
        </div>
        <p className="text-[10px] text-[var(--text-muted)] text-center mt-3">
          المصادر: صحيح البخاري وصحيح مسلم وسنن الترمذي وأبو داود (sunnah.com)
        </p>
      </section>
    </div>
  );
}
