import type { NextConfig } from "next";

// BUILD_MODE=mobile ← تصدير ثابت (output: export) لتغليفه في تطبيق Capacitor.
// الوضع الافتراضي (ويب) يبقى كما هو مع مسارات API عاملة على Vercel.
const isMobileExport = process.env.BUILD_MODE === "mobile";

const nextConfig: NextConfig = {
  ...(isMobileExport ? { output: "export" as const, images: { unoptimized: true } } : {}),
  images: {
    domains: [],
    unoptimized: true,
  },
  async headers() {
    return [
      // ملفات البناء الثابتة: سنة كاملة immutable (أسماؤها تحمل بصمة الإصدار)
      {
        source: "/_next/static/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      // Service Worker: بلا كاش حتى يصل الإصدار الجديد فوراً لأجهزة آيفون
      {
        source: "/sw.js",
        headers: [{ key: "Cache-Control", value: "public, max-age=0, must-revalidate" }],
      },
      // صفحات HTML: بلا كاش عام — كاش HTML لساعة كان يسبب شاشة فارغة على آيفون
      // بعد النشر (HTML قديم يشير لملفات JS حُذفت). اترك الافتراضي من Next.
      {
        source: "/manifest.json",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, must-revalidate" }],
      },
      // عامل OneSignal: بلا كاش حتى لا يعلق إصدار قديم
      {
        source: "/push/onesignal/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=0, must-revalidate" }],
      },
    ];
  },
};

export default nextConfig;
