const API_BASE = "https://api.alquran.cloud/v1";
const CACHE_PREFIX = "quran_cache_";
const CACHE_EXPIRY = 7 * 24 * 60 * 60 * 1000;

interface CacheEntry {
  data: unknown;
  timestamp: number;
}

function getFromCache(key: string): unknown | null {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const entry: CacheEntry = JSON.parse(raw);
    if (Date.now() - entry.timestamp > CACHE_EXPIRY) {
      localStorage.removeItem(CACHE_PREFIX + key);
      return null;
    }
    return entry.data;
  } catch {
    return null;
  }
}

function setCache(key: string, data: unknown): void {
  try {
    const entry: CacheEntry = { data, timestamp: Date.now() };
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(entry));
  } catch {
  }
}

export async function fetchSurah(surahId: number): Promise<{ verses: { number: number; globalNumber: number; text: string; page: number; juz: number }[] }> {
  const cacheKey = `surah_v2_${surahId}`;
  const cached = getFromCache(cacheKey);
  if (cached) return cached as { verses: { number: number; globalNumber: number; text: string; page: number; juz: number }[] };

  const res = await fetch(`${API_BASE}/surah/${surahId}/quran-uthmani`);
  const json = await res.json();
  const verses = json.data.ayahs.map((a: { number: number; numberInSurah: number; text: string; page: number; juz: number }) => ({
    number: a.numberInSurah,
    globalNumber: a.number,
    text: a.text,
    page: a.page,
    juz: a.juz,
  }));

  const result = { verses };
  setCache(cacheKey, result);
  return result;
}

export async function fetchPage(pageNum: number): Promise<{ surahId: number; verseNumber: number; text: string; juz: number; page: number }[]> {
  const cacheKey = `page_v2_${pageNum}`;
  const cached = getFromCache(cacheKey);
  if (cached) return cached as { surahId: number; verseNumber: number; text: string; juz: number; page: number }[];

  const res = await fetch(`${API_BASE}/page/${pageNum}/quran-uthmani`);
  const json = await res.json();
  const verses = json.data.ayahs.map((a: { surah: { number: number }; numberInSurah: number; text: string; juz: number; page: number }) => ({
    surahId: a.surah.number,
    verseNumber: a.numberInSurah,
    text: a.text,
    juz: a.juz,
    page: a.page ?? pageNum,
  }));

  setCache(cacheKey, verses);
  return verses;
}

export async function fetchJuz(juzId: number): Promise<{ surahId: number; verseNumber: number; text: string; page: number }[]> {
  const cacheKey = `juz_${juzId}`;
  const cached = getFromCache(cacheKey);
  if (cached) return cached as { surahId: number; verseNumber: number; text: string; page: number }[];

  const res = await fetch(`${API_BASE}/juz/${juzId}/quran-uthmani`);
  const json = await res.json();
  const verses = json.data.ayahs.map((a: { surah: { number: number }; numberInSurah: number; text: string; page: number }) => ({
    surahId: a.surah.number,
    verseNumber: a.numberInSurah,
    text: a.text,
    page: a.page,
  }));

  setCache(cacheKey, verses);
  return verses;
}

export interface ReciterInfo {
  id: string;
  name: string;
  arabicName: string;
  folder: string;
}

export interface VerseReciterInfo extends ReciterInfo {
  verseEdition: string;
}

export const reciters: VerseReciterInfo[] = [
  { id: "mishaari_raashid_al_3afaasee", name: "Mishary Al-Afasy", arabicName: "مشاري العفاسي", folder: "mishaari_raashid_al_3afaasee", verseEdition: "ar.alafasy" },
  { id: "abdurrahmaan_as-sudays", name: "Abdur-Rahman As-Sudais", arabicName: "عبد الرحمن السديس", folder: "abdurrahmaan_as-sudays", verseEdition: "ar.abdurrahmaansudais" },
  { id: "abdul_basit_murattal", name: "Abdul Basit (Murattal)", arabicName: "عبد الباسط - مرتل", folder: "abdul_basit_murattal", verseEdition: "ar.abdulbasitmurattal" },
  { id: "sa3ood_al-shuraym", name: "Saud Ash-Shuraym", arabicName: "سعود الشريم", folder: "sa3ood_al-shuraym", verseEdition: "ar.saoodshuraym" },
  { id: "muhammad_ayyub", name: "Muhammad Ayyoub", arabicName: "محمد أيوب", folder: "muhammad_ayyub", verseEdition: "ar.muhammadayyoub" },
  { id: "mahmood_khaleel_al-husaree", name: "Mahmoud Al-Husary", arabicName: "محمود الحصري", folder: "mahmood_khaleel_al-husaree", verseEdition: "ar.husary" },
  { id: "muhammad_siddeeq_al-minshaawee", name: "Al-Minshawi", arabicName: "محمد صديق المنشاوي", folder: "muhammad_siddeeq_al-minshaawee", verseEdition: "ar.minshawi" },
  { id: "muhammad_jibreel", name: "Muhammad Jibreel", arabicName: "محمد جبريل", folder: "muhammad_jibreel", verseEdition: "ar.muhammadjibreel" },
];

export function getAudioUrl(_reciterId: string, surahId: number): string {
  const reciter = reciters.find((r) => r.id === _reciterId);
  const folder = reciter?.folder || "abdurrahmaan_as-sudays";
  return `https://download.quranicaudio.com/quran/${folder}/${String(surahId).padStart(3, "0")}.mp3`;
}

export function getAudioUrlAlt(reciterId: string, surahId: number): string {
  return getAudioUrl(reciterId, surahId);
}

export async function fetchTafsir(surahId: number, verseNumber: number): Promise<string> {
  const cacheKey = `tafsir_v2_${surahId}_${verseNumber}`;
  const cached = getFromCache(cacheKey);
  if (cached) return cached as string;

  const endpoints = [
    `https://quranenc.com/api/v1/translation/aya/arabic_moyassar/${surahId}/${verseNumber}`,
    `${API_BASE}/ayah/${surahId}:${verseNumber}/ar.muyassar`,
    `${API_BASE}/ayah/${surahId}:${verseNumber}/ar.jalalayn`,
  ];

  for (const url of endpoints) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const json = await res.json();
      const text: string =
        json?.result?.translation ||
        json?.data?.text ||
        "";
      if (text && text.trim().length > 0) {
        setCache(cacheKey, text);
        return text;
      }
    } catch {
      continue;
    }
  }
  return "";
}

export interface SearchMatch {
  surahId: number;
  verseNumber: number;
  text: string;
  page: number;
  juz: number;
}

export function normalizeArabic(text: string): string {
  return text
    .replace(/[ً-ٰٟۖ-ۭ]/g, "")
    .replace(/ـ/g, "") // التطويل
    .replace(/[آأإٱ]/g, "ا") // كل أشكال الألف بما فيها ألف الوصل ٱ
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .trim();
}

export async function searchQuran(query: string): Promise<SearchMatch[]> {
  const q = query.trim();
  if (!q) return [];
  const cacheKey = `search_v4_${q}`;
  const cached = getFromCache(cacheKey);
  if (cached) return cached as SearchMatch[];

  try {
    const res = await fetch(`${API_BASE}/search/${encodeURIComponent(q)}/all/quran-simple`);
    const json = await res.json();
    const matches: SearchMatch[] = (json.data?.matches || []).map((m: {
      surah: { number: number };
      numberInSurah: number;
      text: string;
      page: number;
      juz: number;
    }) => ({
      surahId: m.surah.number,
      verseNumber: m.numberInSurah,
      text: m.text,
      page: m.page,
      juz: m.juz,
    }));

    if (matches.length > 0) {
      setCache(cacheKey, matches);
      return matches;
    }
  } catch {
    /* fall through to substring search */
  }

  return [];
}

let fullQuranCache: SearchMatch[] | null = null;

export async function loadFullQuran(): Promise<SearchMatch[]> {
  if (fullQuranCache) return fullQuranCache;
  // نسخة "simple" تستخدم الرسم الإملائي القياسي (ألف عادية بدل ألف الخنجرية/الوصل)
  // مما يجعل البحث بكلمات مثل: الناس، مالك، الرحمن يعمل بشكل صحيح
  const cached = getFromCache("full_quran_v2_simple");
  if (cached) {
    fullQuranCache = cached as SearchMatch[];
    return fullQuranCache;
  }
  const res = await fetch(`${API_BASE}/quran/quran-simple`);
  if (!res.ok) throw new Error("failed to load full quran");
  const json = await res.json();
  if (!json?.data?.surahs) throw new Error("invalid full quran response");
  const verses: SearchMatch[] = [];
  for (const sura of json.data.surahs) {
    for (const ayah of sura.ayahs) {
      verses.push({
        surahId: sura.number,
        verseNumber: ayah.numberInSurah,
        text: ayah.text,
        page: ayah.page,
        juz: ayah.juz,
      });
    }
  }
  fullQuranCache = verses;
  setCache("full_quran_v2_simple", verses);
  return verses;
}

export async function searchDeep(query: string): Promise<SearchMatch[]> {
  const q = normalizeArabic(query.trim());
  if (!q) return [];
  let all: SearchMatch[];
  try {
    all = await loadFullQuran();
  } catch {
    // الإنترنت أو تحميل المصحف الكامل تعذّر — نرجع لبحث الـ API كبديل
    return searchQuran(query);
  }
  const matches = all.filter((v) => normalizeArabic(v.text).includes(q));
  // لو لم يجد البحث الشامل شيئاً، جرّب بحث الـ API ككلمة كاملة
  if (matches.length === 0) {
    try {
      const api = await searchQuran(query);
      if (api.length > 0) return api;
    } catch { /* تجاهل */ }
  }
  return matches;
}

export async function countOccurrences(query: string): Promise<{ verses: number; occurrences: number }> {
  const q = normalizeArabic(query.trim());
  if (!q) return { verses: 0, occurrences: 0 };
  let all: SearchMatch[];
  try {
    all = await loadFullQuran();
  } catch {
    return { verses: 0, occurrences: 0 };
  }
  let verses = 0;
  let occurrences = 0;
  for (const v of all) {
    const t = normalizeArabic(v.text);
    let i = 0;
    let c = 0;
    while ((i = t.indexOf(q, i)) !== -1) {
      c++;
      i += q.length;
    }
    if (c > 0) {
      verses++;
      occurrences += c;
    }
  }
  return { verses, occurrences };
}

export function getVerseAudioUrl(reciterFolder: string, surahId: number, verseNumber: number): string {
  const surahPadded = String(surahId).padStart(3, "0");
  const versePadded = String(verseNumber).padStart(3, "0");
  return `https://download.quranicaudio.com/quran/${reciterFolder}/${surahPadded}${versePadded}.mp3`;
}

export function getVerseAudioUrlAlt(reciterFolder: string, surahId: number, verseNumber: number): string {
  return `https://cdn.islamic.network/quran/audio/128/${getReciterIdFromFolder(reciterFolder)}/${surahId}/${verseNumber}.mp3`;
}

function getReciterIdFromFolder(folder: string): string {
  const map: Record<string, string> = {
    "mishaari_raashid_al_3afaasee": "ar.abdurrahmaansudais",
    "abdurrahmaan_as-sudays": "ar.abdurrahmaansudais",
    "abdul_basit_murattal": "ar.abdulbasitmurattal",
    "sa3ood_al-shuraym": "ar.saudalshuraim",
    "yasser_ad-dussary": "ar.yasseraldawari",
    "sahl_yaaseen": "ar.shaatree",
  };
  return map[folder] || "ar.abdurrahmaansudais";
}
