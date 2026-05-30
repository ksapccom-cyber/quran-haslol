"use client";

import { useEffect, useState, useCallback } from "react";
import { detectLocation, UserLocation, saveLocation, clearLocation } from "@/lib/location";
import { fetchQiblaDirection } from "@/lib/prayer";

const KAABA = { lat: 21.4225, lng: 39.8262 };

export default function QiblaPage() {
  const [loc, setLoc] = useState<UserLocation | null>(null);
  const [direction, setDirection] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [heading, setHeading] = useState<number | null>(null);
  const [compassActive, setCompassActive] = useState(false);
  const [cityInput, setCityInput] = useState("");

  const compute = useCallback(async (location: UserLocation) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetchQiblaDirection(location.latitude, location.longitude);
      setDirection(res.direction);
    } catch {
      const dir = bearingTo(location.latitude, location.longitude, KAABA.lat, KAABA.lng);
      setDirection(dir);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    detectLocation()
      .then((l) => {
        setLoc(l);
        compute(l);
      })
      .catch((e) => {
        setError(e instanceof Error ? e.message : "تعذر تحديد الموقع");
        setLoading(false);
      });
  }, [compute]);

  const enableCompass = async () => {
    if (typeof window === "undefined") return;
    const DeviceOrientationEventMaybe = (window as unknown as { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } }).DeviceOrientationEvent;
    if (DeviceOrientationEventMaybe?.requestPermission) {
      try {
        const perm = await DeviceOrientationEventMaybe.requestPermission();
        if (perm !== "granted") {
          setError("صلاحية البوصلة مرفوضة");
          return;
        }
      } catch {
        setError("تعذر تفعيل البوصلة");
        return;
      }
    }
    setCompassActive(true);
    window.addEventListener("deviceorientation", handleOrientation as EventListener);
    window.addEventListener("deviceorientationabsolute", handleOrientation as EventListener);
  };

  const handleOrientation = (e: DeviceOrientationEvent) => {
    const withWebkit = e as DeviceOrientationEvent & { webkitCompassHeading?: number };
    let h: number | null = null;
    if (typeof withWebkit.webkitCompassHeading === "number") {
      h = withWebkit.webkitCompassHeading;
    } else if (typeof e.alpha === "number") {
      h = 360 - e.alpha;
    }
    if (h !== null) setHeading(h);
  };

  useEffect(() => {
    return () => {
      window.removeEventListener("deviceorientation", handleOrientation as EventListener);
      window.removeEventListener("deviceorientationabsolute", handleOrientation as EventListener);
    };
  }, []);

  const handleRelocate = async () => {
    clearLocation();
    setLoading(true);
    try {
      const l = await detectLocation();
      setLoc(l);
      compute(l);
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر تحديد الموقع");
      setLoading(false);
    }
  };

  const handleManualCity = async () => {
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
      setCityInput("");
      compute(l);
    } catch {
      setError("تعذر البحث عن المدينة");
    }
  };

  const distanceKm = loc ? haversineKm(loc.latitude, loc.longitude, KAABA.lat, KAABA.lng) : null;
  const arrowRotation = direction !== null && heading !== null ? direction - heading : direction || 0;

  const QIBLA_FINDER_URL = "https://qiblafinder.withgoogle.com/intl/ar/desktop";

  const directionsSrc = loc
    ? `https://www.google.com/maps/dir/?api=1&origin=${loc.latitude},${loc.longitude}&destination=${KAABA.lat},${KAABA.lng}&travelmode=walking`
    : "";

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      <div className="text-center mb-6 fade-in">
        <div className="inline-flex items-center gap-2 bg-[var(--gold-light)] text-[var(--gold-dark)] px-4 py-1 rounded-full text-xs font-medium mb-3">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2L4 5v6c0 5.55 3.84 10.74 8 12 4.16-1.26 8-6.45 8-12V5l-8-3z" />
          </svg>
          اتجاه القبلة
        </div>
        <h1 className="text-3xl font-bold text-[var(--primary-dark)]">القبلة</h1>
        {loc && (
          <p className="text-[var(--text-muted)] text-sm mt-1">
            من {loc.city || `${loc.latitude.toFixed(2)}, ${loc.longitude.toFixed(2)}`}{loc.country ? ` • ${loc.country}` : ""}
          </p>
        )}
      </div>

      {error && (
        <div className="bg-[var(--danger)]/10 text-[var(--danger)] p-3 rounded-xl text-sm mb-4 text-center">{error}</div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
        <button type="button" onClick={handleRelocate} className="px-4 py-2 bg-[var(--card)] border border-[var(--border)] rounded-lg text-sm hover:bg-[var(--card-hover)] inline-flex items-center gap-2">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5a2.5 2.5 0 010-5 2.5 2.5 0 010 5z" />
          </svg>
          تحديد موقعي
        </button>
        <div className="flex items-center gap-2 bg-[var(--card)] border border-[var(--border)] rounded-lg p-1">
          <input
            type="text"
            placeholder="بحث عن مدينة..."
            value={cityInput}
            onChange={(e) => setCityInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleManualCity()}
            className="px-3 py-1.5 text-sm bg-transparent focus:outline-none text-[var(--foreground)] w-48"
          />
          <button type="button" onClick={handleManualCity} className="px-3 py-1.5 bg-[var(--primary)] text-white rounded text-xs">بحث</button>
        </div>
      </div>

      {loading && (
        <div className="text-center py-12">
          <div className="animate-spin w-10 h-10 border-4 border-[var(--primary)] border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-[var(--text-muted)]">جاري حساب اتجاه القبلة...</p>
        </div>
      )}

      {!loading && direction !== null && (
        <>
          <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 mb-6 text-center">
            <p className="text-sm text-[var(--text-muted)] mb-2">اتجاه القبلة من موقعك</p>
            <p className="text-5xl font-bold text-[var(--primary)] mb-2">{direction.toFixed(1)}°</p>
            <p className="text-xs text-[var(--text-muted)]">من الشمال باتجاه عقارب الساعة</p>
            {distanceKm !== null && (
              <p className="text-sm text-[var(--gold-dark)] mt-3">
                المسافة إلى الكعبة: <span className="font-bold">{distanceKm.toLocaleString("ar-SA", { maximumFractionDigits: 0 })} كم</span>
              </p>
            )}
          </div>

          <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 mb-6">
            <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
              <h3 className="text-lg font-bold text-[var(--primary-dark)]">البوصلة</h3>
              {!compassActive && (
                <button type="button" onClick={enableCompass} className="px-4 py-2 bg-[var(--primary)] text-white rounded-lg text-sm">
                  تفعيل البوصلة (الجوال)
                </button>
              )}
            </div>
            <div className="relative w-64 h-64 mx-auto">
              <div className="absolute inset-0 rounded-full border-4 border-[var(--gold)] bg-[var(--card-hover)] flex items-center justify-center">
                <div className="absolute inset-2 rounded-full border border-[var(--border)]" />
                <span className="absolute top-2 text-xs font-bold text-[var(--gold-dark)]">شمال</span>
                <span className="absolute bottom-2 text-xs font-bold text-[var(--gold-dark)]">جنوب</span>
                <span className="absolute right-3 text-xs font-bold text-[var(--gold-dark)]">شرق</span>
                <span className="absolute left-3 text-xs font-bold text-[var(--gold-dark)]">غرب</span>
                <div
                  className="absolute w-2 h-32 origin-bottom transition-transform duration-300"
                  style={{
                    bottom: "50%",
                    transform: `rotate(${arrowRotation}deg)`,
                  }}
                >
                  <div className="w-0 h-0 mx-auto border-l-8 border-r-8 border-b-[24px] border-l-transparent border-r-transparent border-b-[var(--primary)]" />
                  <div className="w-1 flex-1 bg-[var(--primary)] mx-auto" style={{ height: "108px" }} />
                </div>
                <div className="absolute w-3 h-3 rounded-full bg-[var(--gold-dark)]" />
              </div>
            </div>
            <p className="text-center text-xs text-[var(--text-muted)] mt-4">
              {compassActive
                ? "أدر هاتفك حتى تتجه الإبرة إلى الأعلى — أنت متجه نحو القبلة"
                : "السهم يشير إلى اتجاه القبلة من الشمال. فعّل البوصلة على الجوال للحصول على بوصلة حية"}
            </p>
          </div>

          <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 mb-4 text-center">
            <h3 className="text-lg font-bold text-[var(--primary-dark)] mb-2">تحديد القبلة بدقة من جوجل</h3>
            <p className="text-sm text-[var(--text-muted)] mb-4">
              أداة «Qibla Finder» من جوجل تستخدم كاميرا جهازك والواقع المعزّز لتوجيهك نحو القبلة.
              تُفتح في نافذة جديدة لأنها تحتاج إذن الكاميرا وشاشة كاملة.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <a
                href={QIBLA_FINDER_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 bg-[var(--primary)] text-white rounded-lg text-sm font-medium hover:opacity-90 inline-flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2L4 5v6c0 5.55 3.84 10.74 8 12 4.16-1.26 8-6.45 8-12V5l-8-3z" />
                </svg>
                افتح أداة تحديد القبلة من جوجل
              </a>
              {directionsSrc && (
                <a
                  href={directionsSrc}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-2.5 bg-[var(--card)] border border-[var(--border)] text-[var(--foreground)] rounded-lg text-sm font-medium hover:bg-[var(--card-hover)] inline-flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M21.71 11.29l-9-9a.996.996 0 00-1.41 0l-9 9a.996.996 0 000 1.41l9 9c.39.39 1.02.39 1.41 0l9-9a.996.996 0 000-1.41zM14 14.5V12h-4v3H8v-4c0-.55.45-1 1-1h5V7.5l3.5 3.5-3.5 3.5z" />
                  </svg>
                  المسار إلى الكعبة في خرائط جوجل
                </a>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function deg2rad(d: number) {
  return (d * Math.PI) / 180;
}

function rad2deg(r: number) {
  return (r * 180) / Math.PI;
}

function bearingTo(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const φ1 = deg2rad(lat1);
  const φ2 = deg2rad(lat2);
  const λ1 = deg2rad(lng1);
  const λ2 = deg2rad(lng2);
  const y = Math.sin(λ2 - λ1) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(λ2 - λ1);
  return (rad2deg(Math.atan2(y, x)) + 360) % 360;
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const φ1 = deg2rad(lat1);
  const φ2 = deg2rad(lat2);
  const Δφ = deg2rad(lat2 - lat1);
  const Δλ = deg2rad(lng2 - lng1);
  const a = Math.sin(Δφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
