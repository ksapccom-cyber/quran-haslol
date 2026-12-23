"use client";

export interface UserLocation {
  latitude: number;
  longitude: number;
  city?: string;
  country?: string;
  timezone?: string;
}

const STORAGE_KEY = "user_location_v1";

export function saveLocation(loc: UserLocation): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(loc));
    window.dispatchEvent(new Event("adhan-location-changed"));
  } catch {
    /* silent */
  }
}

export function getSavedLocation(): UserLocation | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as UserLocation) : null;
  } catch {
    return null;
  }
}

export function clearLocation(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* silent */
  }
}

export function getBrowserLocation(): Promise<{ latitude: number; longitude: number }> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      reject(new Error("الموقع غير مدعوم في هذا المتصفح"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
      (err) => reject(err),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 }
    );
  });
}

export async function reverseGeocode(lat: number, lng: number): Promise<{ city: string; country: string }> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&accept-language=ar`,
      { headers: { "User-Agent": "QuranHaslolApp/1.0" } }
    );
    if (!res.ok) throw new Error("geocode failed");
    const json = await res.json();
    const addr = json.address || {};
    return {
      city: addr.city || addr.town || addr.village || addr.suburb || addr.county || addr.state || "",
      country: addr.country || "",
    };
  } catch {
    return { city: "", country: "" };
  }
}

/**
 * تحديد الموقع عبر عنوان IP من عدة مزوّدين بالتوازي.
 * المزوّد الواحد (ipapi.co) له حد معدّل صارم ويفشل كثيراً — وكان فشله يعني
 * عدم تحميل المواقيت إطلاقاً، وبالتالي لا أذان ولا إشعارات. الآن أول نجاح يفوز.
 */
async function tryIpProvider(url: string, map: (j: Record<string, unknown>) => UserLocation | null): Promise<UserLocation | null> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 7000);
    const res = await fetch(url, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const j = (await res.json()) as Record<string, unknown>;
    return map(j);
  } catch {
    return null;
  }
}

export async function ipFallbackLocation(): Promise<UserLocation | null> {
  const num = (v: unknown): number => (typeof v === "number" ? v : parseFloat(String(v ?? "")));
  const providers: Array<Promise<UserLocation | null>> = [
    tryIpProvider("https://ipapi.co/json/", (j) => {
      const lat = num(j.latitude);
      const lng = num(j.longitude);
      if (!isFinite(lat) || !isFinite(lng)) return null;
      return { latitude: lat, longitude: lng, city: (j.city as string) || "", country: (j.country_name as string) || "", timezone: (j.timezone as string) || undefined };
    }),
    tryIpProvider("https://ipwho.is/", (j) => {
      if (j.success === false) return null;
      const lat = num(j.latitude);
      const lng = num(j.longitude);
      if (!isFinite(lat) || !isFinite(lng)) return null;
      const tz = (j.timezone as { id?: string })?.id;
      return { latitude: lat, longitude: lng, city: (j.city as string) || "", country: (j.country as string) || "", timezone: tz || undefined };
    }),
    tryIpProvider("https://freeipapi.com/api/json/", (j) => {
      const lat = num(j.latitude);
      const lng = num(j.longitude);
      if (!isFinite(lat) || !isFinite(lng)) return null;
      return { latitude: lat, longitude: lng, city: (j.cityName as string) || "", country: (j.countryName as string) || "", timezone: (j.timeZone as string) || undefined };
    }),
  ];
  // أول مزوّد ينجح يفوز، والبقية تُهمَل
  try {
    return await Promise.any(providers);
  } catch {
    return null; // فشل الجميع
  }
}

/**
 * الموقع المحفوظ، وإلا فيُحاول تحديده عبر IP ويُحفَظ فوراً حتى لا تتكرر المحاولة.
 * تُستخدمها صفح المواقيت ومحرك الأذان معاً حتى لا يختلفا في مصدر المواقيت.
 */
export async function resolveLocation(): Promise<UserLocation | null> {
  const saved = getSavedLocation();
  if (saved) return saved;
  const ip = await ipFallbackLocation();
  if (ip) {
    saveLocation(ip);
    return ip;
  }
  return null;
}

export async function detectLocation(): Promise<UserLocation> {
  const saved = getSavedLocation();
  if (saved) return saved;

  try {
    const browser = await getBrowserLocation();
    const place = await reverseGeocode(browser.latitude, browser.longitude);
    const loc: UserLocation = { ...browser, ...place };
    saveLocation(loc);
    return loc;
  } catch {
    const ip = await ipFallbackLocation();
    if (ip) {
      saveLocation(ip);
      return ip;
    }
    throw new Error("تعذر تحديد الموقع");
  }
}
