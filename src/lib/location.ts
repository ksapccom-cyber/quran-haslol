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

export async function ipFallbackLocation(): Promise<UserLocation | null> {
  try {
    const res = await fetch("https://ipapi.co/json/");
    if (!res.ok) return null;
    const json = await res.json();
    return {
      latitude: json.latitude,
      longitude: json.longitude,
      city: json.city || "",
      country: json.country_name || "",
      timezone: json.timezone,
    };
  } catch {
    return null;
  }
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
