"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getReadingPosition, ReadingPosition } from "@/lib/reading";
import { getBookmarks } from "@/lib/bookmarks";
import HomepageWidgets from "@/components/HomepageWidgets";

interface FeatureCard {
  href: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  color: string;
  badge?: string;
}

export default function HomePage() {
  const [lastRead, setLastRead] = useState<ReadingPosition | null>(null);
  const [bookmarkCount, setBookmarkCount] = useState(0);

  useEffect(() => {
    setLastRead(getReadingPosition());
    setBookmarkCount(getBookmarks().length);
  }, []);

  const features: FeatureCard[] = [
    {
      href: "/surah/1",
      title: "التلاوة الصوتية",
      description: "استمع للقرآن بأصوات أشهر القراء مع تظليل الآية المُتلاة",
      icon: (
        <svg className="w-7 h-7" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z" />
        </svg>
      ),
      color: "from-emerald-500 to-teal-600",
    },
    {
      href: "/page/1",
      title: "المصحف",
      description: "تصفح القرآن بنسخة مصحف المدينة النبوية بأرقام الآيات والصفحات والأجزاء",
      icon: (
        <svg className="w-7 h-7" fill="currentColor" viewBox="0 0 24 24">
          <path d="M21 5c-1.11-.35-2.33-.5-3.5-.5-1.95 0-4.05.4-5.5 1.5-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 20.45 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5 1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1.05.1.05.15.05.25.05.25 0 .5-.25.5-.5V6c-.6-.45-1.25-.75-2-1z" />
        </svg>
      ),
      color: "from-amber-500 to-orange-500",
    },
    {
      href: "/prayer",
      title: "مواقيت الصلاة",
      description: "مواعيد الصلاة حول العالم مع تحديد الموقع تلقائياً وأذان وتنبيهات",
      icon: (
        <svg className="w-7 h-7" fill="currentColor" viewBox="0 0 24 24">
          <path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z" />
        </svg>
      ),
      color: "from-sky-500 to-blue-600",
    },
    {
      href: "/qibla",
      title: "اتجاه القبلة",
      description: "بوصلة لتحديد اتجاه القبلة وخريطة الكعبة المشرفة",
      icon: (
        <svg className="w-7 h-7" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2L4 5v6c0 5.55 3.84 10.74 8 12 4.16-1.26 8-6.45 8-12V5l-8-3z" />
        </svg>
      ),
      color: "from-teal-500 to-cyan-600",
    },
    {
      href: "/daily",
      title: "السور الدائمة",
      description: "السور الموصى بقراءتها يومياً وأسبوعياً كالكهف والملك والمعوذات",
      icon: (
        <svg className="w-7 h-7" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
      ),
      color: "from-yellow-500 to-amber-600",
    },
    {
      href: "/athkar",
      title: "الأذكار",
      description: "حصن المسلم: أذكار الصباح والمساء والنوم وبعد الصلاة مع عداد",
      icon: (
        <svg className="w-7 h-7" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2L4 5v6c0 5.55 3.84 10.74 8 12 4.16-1.26 8-6.45 8-12V5l-8-3z" />
        </svg>
      ),
      color: "from-violet-500 to-purple-600",
    },
    {
      href: "/tafsir",
      title: "التفسير",
      description: "التفسير الميسر لكل آية مع إمكانية الاستماع",
      icon: (
        <svg className="w-7 h-7" fill="currentColor" viewBox="0 0 24 24">
          <path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z" />
        </svg>
      ),
      color: "from-blue-500 to-indigo-600",
    },
    {
      href: "/search",
      title: "البحث",
      description: "ابحث عن أي كلمة أو آية في القرآن الكريم",
      icon: (
        <svg className="w-7 h-7" fill="currentColor" viewBox="0 0 24 24">
          <path d="M15.5 14h-.79l-.28-.27a6.471 6.471 0 001.48-5.34c-.47-2.78-2.79-5-5.59-5.34a6.505 6.505 0 00-7.27 7.27c.34 2.8 2.56 5.12 5.34 5.59a6.471 6.471 0 005.34-1.48l.27.28v.79l4.25 4.25c.41.41 1.08.41 1.49 0 .41-.41.41-1.08 0-1.49L15.5 14zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" />
        </svg>
      ),
      color: "from-cyan-500 to-blue-500",
    },
    {
      href: "/khatma",
      title: "ختماتي",
      description: "تابع تقدم الختمة الحالية وسلسلة قراءتك اليومية",
      icon: (
        <svg className="w-7 h-7" fill="currentColor" viewBox="0 0 24 24">
          <path d="M13.5.67s.74 2.65.74 4.8c0 2.06-1.35 3.73-3.41 3.73-2.07 0-3.63-1.67-3.63-3.73l.03-.36C5.21 7.51 4 10.62 4 14c0 4.42 3.58 8 8 8s8-3.58 8-8C20 8.61 17.41 3.8 13.5.67z" />
        </svg>
      ),
      color: "from-orange-500 to-red-500",
    },
    {
      href: "/hifz",
      title: "حفظي",
      description: "صفحاتي المحفوظة مع جدول مراجعة ذكي (1-3-7-14-30-60 يوم)",
      icon: (
        <svg className="w-7 h-7" fill="currentColor" viewBox="0 0 24 24">
          <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
        </svg>
      ),
      color: "from-fuchsia-500 to-pink-600",
    },
    {
      href: "/bookmarks",
      title: "علاماتي",
      description: "احفظ مواضع التكرار والآيات المهمة للعودة إليها بسرعة",
      icon: (
        <svg className="w-7 h-7" fill="currentColor" viewBox="0 0 24 24">
          <path d="M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2z" />
        </svg>
      ),
      color: "from-pink-500 to-rose-600",
      badge: bookmarkCount > 0 ? String(bookmarkCount) : undefined,
    },
    {
      href: "/tests",
      title: "الاختبارات",
      description: "اختبار التجويد وتلاوة بالصوت للتدرب وتقييم النفس",
      icon: (
        <svg className="w-7 h-7" fill="currentColor" viewBox="0 0 24 24">
          <path d="M9 16.2l-3.5-3.5a.984.984 0 00-1.4 0 .984.984 0 000 1.4l4.19 4.19c.39.39 1.02.39 1.41 0L20.3 7.7a.984.984 0 000-1.4.984.984 0 00-1.4 0L9 16.2z" />
        </svg>
      ),
      color: "from-green-500 to-emerald-600",
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="text-center mb-10 fade-in">
        <div className="inline-block bg-gradient-to-br from-[var(--gold-light)] to-[var(--card)] rounded-full p-5 mb-4 shadow-md">
          <img src="/quran123.png" alt="القرآن الكريم" className="w-16 h-16 rounded-full" />
        </div>
        <h1 className="text-4xl md:text-5xl font-bold text-[var(--primary-dark)] mb-2" style={{ fontFamily: "var(--font-quran)" }}>
          القرآن الكريم
        </h1>
        <p className="text-[var(--gold-dark)] text-sm md:text-base font-medium">مصحف المدينة النبوية</p>
        <p className="text-[var(--text-muted)] text-xs md:text-sm mt-2 max-w-md mx-auto">
          استماع، تصفح، تفسير، أذكار وعلامات حفظ — كل ما تحتاج في تطبيق واحد
        </p>
      </div>

      <HomepageWidgets />

      {lastRead && (
        <Link
          href={`/page/${lastRead.page}`}
          className="block mb-6 bg-gradient-to-l from-[var(--primary-dark)] to-[var(--primary)] text-white rounded-2xl p-5 hover:shadow-xl transition-shadow fade-in"
        >
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center backdrop-blur">
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M10 1L4 6v2h2v4h4V8h2l6-5-4-4-4 2V1zm4 10l-6 5 4 4 4-2v1l6-5-4-4-4 2v-1z"/>
                </svg>
              </div>
              <div>
                <p className="text-xs opacity-90">متابعة القراءة</p>
                <p className="text-lg font-bold">{lastRead.surahName}</p>
                <p className="text-xs opacity-80">صفحة {lastRead.page}</p>
              </div>
            </div>
            <span className="text-white/90 text-sm">اضغط للمتابعة ←</span>
          </div>
        </Link>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {features.map((f) => (
          <Link
            key={f.href}
            href={f.href}
            className="group relative bg-[var(--card)] border border-[var(--border)] rounded-2xl p-5 hover:shadow-xl transition-all duration-300 hover:-translate-y-1 overflow-hidden"
          >
            <div className={`absolute -top-10 -left-10 w-24 h-24 rounded-full bg-gradient-to-br ${f.color} opacity-10 group-hover:opacity-20 transition-opacity`} />
            <div className="relative">
              <div className={`inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br ${f.color} text-white mb-3 shadow-md`}>
                {f.icon}
              </div>
              {f.badge && (
                <span className="absolute top-0 right-0 bg-[var(--danger)] text-white text-[10px] font-bold rounded-full min-w-[20px] h-5 px-1.5 flex items-center justify-center">
                  {f.badge}
                </span>
              )}
              <h3 className="text-lg font-bold text-[var(--primary-dark)] mb-1">{f.title}</h3>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">{f.description}</p>
              <div className="mt-3 text-xs text-[var(--primary)] font-medium opacity-70 group-hover:opacity-100">
                افتح ←
              </div>
            </div>
          </Link>
        ))}
      </div>

      <div className="mt-10 text-center">
        <p className="text-xs text-[var(--text-muted)] italic">
          ﴿ إِنَّ هَٰذَا الْقُرْآنَ يَهْدِي لِلَّتِي هِيَ أَقْوَمُ ﴾
        </p>
        <p className="text-[10px] text-[var(--text-muted)] opacity-60 mt-1">سورة الإسراء - آية 9</p>
      </div>
    </div>
  );
}
