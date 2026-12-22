// v4: إزالة "/" من precache — تخزين HTML التنقل عند التثبيت كان يسبب صفحة
// فارغة لا تفتح على آيفون (HTML قديم يشير لملفات JS محذوفة بعد النشر)
const VERSION = "v5";
const STATIC_CACHE = `quran-static-${VERSION}`;
const RUNTIME_CACHE = `quran-runtime-${VERSION}`;
const AUDIO_CACHE = `quran-audio-${VERSION}`;

const PRECACHE = [
  "/manifest.json",
  "/quran123.png",
  "/icon-192.png",
  "/icon-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(
        names
          .filter((n) => ![STATIC_CACHE, RUNTIME_CACHE, AUDIO_CACHE].includes(n))
          .map((n) => caches.delete(n))
      )
    ).then(() => self.clients.claim())
  );
});

function isAudio(url) {
  return /\.mp3($|\?)/i.test(url) || url.includes("cdn.islamic.network/quran/audio") || url.includes("everyayah.com") || url.includes("islamcan.com/audio");
}

function isQuranApi(url) {
  return url.includes("api.alquran.cloud") || url.includes("quranenc.com") || url.includes("api.aladhan.com");
}

function isNextAsset(url) {
  return url.includes("/_next/") || url.includes("/fonts/");
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = req.url;

  if (isAudio(url)) {
    event.respondWith(
      caches.open(AUDIO_CACHE).then(async (cache) => {
        const cached = await cache.match(req, { ignoreVary: true });
        if (cached) return cached;
        try {
          const res = await fetch(req);
          if (res.ok) cache.put(req, res.clone());
          return res;
        } catch {
          return cached || Response.error();
        }
      })
    );
    return;
  }

  // التنقل بين الصفحات: الشبكة أولاً، والنسخة المخزنة احتياطياً عند انقطاع النت فقط
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const clone = res.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put("/", clone));
          }
          return res;
        })
        .catch(() => caches.match("/").then((r) => r || Response.error()))
    );
    return;
  }

  // مواقيت الصلاة: الشبكة حصراً أولاً — تقديم مواقيت مخزنة قديمة كان يؤذّن بوقت خاطئ/لا يؤذّن
  if (url.includes("api.aladhan.com")) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const clone = res.clone();
            caches.open(RUNTIME_CACHE).then((cache) => cache.put(req, clone));
          }
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || Response.error()))
    );
    return;
  }

  if (isQuranApi(url) || isNextAsset(url)) {
    event.respondWith(
      caches.open(RUNTIME_CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        const fetchPromise = fetch(req).then((res) => {
          if (res.ok) cache.put(req, res.clone());
          return res;
        }).catch(() => cached);
        return cached || fetchPromise;
      })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (!res || res.status !== 200) return res;
        const clone = res.clone();
        caches.open(RUNTIME_CACHE).then((cache) => cache.put(req, clone));
        return res;
      }).catch(() => caches.match("/"));
    })
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "skipWaiting") self.skipWaiting();
});
