"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getReadingPosition, ReadingPosition } from "@/lib/reading";
import { getBookmarks } from "@/lib/bookmarks";
import FontControls from "@/components/FontControls";

interface FeatureCard {
  href: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  color: string;
  badge?: string;
}

const iconProps = "w-9 h-9 sm:w-11 sm:h-11";

export default function HomePage() {
  const [lastRead, setLastRead] = useState<ReadingPosition | null>(null);
  const [bookmarkCount, setBookmarkCount] = useState(0);

  useEffect(() => {
    setLastRead(getReadingPosition());
    setBookmarkCount(getBookmarks().length);
  }, []);

  // الترتيب: الأذكار أول أيقونة — ثم باقي المحتوى كمربعات ملونة تظهر فور فتح التطبيق
  const features: FeatureCard[] = [
    {
      href: "/athkar",
      title: "الأذكار",
      description: "حصن المسلم مع عدّاد وأذكارك الخاصة",
      icon: (
        <svg className={iconProps} fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2L4 5v6c0 5.55 3.84 10.74 8 12 4.16-1.26 8-6.45 8-12V5l-8-3zM12 5.5l5 1.9v3.6c0 3.9-2.7 7.5-5 9-2.3-1.5-5-5.1-5-9V7.4l5-1.9z" />
        </svg>
      ),
      color: "from-violet-600 to-fuchsia-500",
    },
    {
      href: "/surah/1",
      title: "التلاوة الصوتية",
      description: "استمع بأصوات أشهر القراء مع التظليل",
      icon: (
        <svg className={iconProps} fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z" />
        </svg>
      ),
      color: "from-emerald-600 to-teal-500",
    },
    {
      href: "/page/1",
      title: "المصحف",
      description: "مصحف المدينة بأرقام الآيات والصفحات",
      icon: (
        <svg className={iconProps} fill="currentColor" viewBox="0 0 24 24">
          <path d="M21 5c-1.11-.35-2.33-.5-3.5-.5-1.95 0-4.05.4-5.5 1.5-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 20.45 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5 1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1.05.1.05.15.05.25.05.25 0 .5-.25.5-.5V6c-.6-.45-1.25-.75-2-1z" />
        </svg>
      ),
      color: "from-amber-500 to-orange-600",
    },
    {
      href: "/prayer",
      title: "مواقيت الصلاة",
      description: "مواعيد الصلاة وأذان تلقائي بمؤذن تختاره",
      icon: (
        <svg className={iconProps} fill="currentColor" viewBox="0 0 24 24">
          <path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z" />
        </svg>
      ),
      color: "from-sky-600 to-blue-500",
    },
    {
      href: "/qibla",
      title: "اتجاه القبلة",
      description: "بوصلة القبلة وخريطة الكعبة المشرفة",
      icon: (
        <svg className={iconProps} fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2L4 5v6c0 5.55 3.84 10.74 8 12 4.16-1.26 8-6.45 8-12V5l-8-3z" />
        </svg>
      ),
      color: "from-cyan-600 to-teal-500",
    },
    {
      href: "/tafsir",
      title: "التفسير",
      description: "التفسير الميسر لكل آية مع الاستماع",
      icon: (
        <svg className={iconProps} fill="currentColor" viewBox="0 0 24 24">
          <path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z" />
        </svg>
      ),
      color: "from-indigo-600 to-blue-500",
    },
    {
      href: "/daily",
      title: "السور الدائمة",
      description: "الكهف والملك والمعوذات يومياً",
      icon: (
        <svg className={iconProps} fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
      ),
      color: "from-orange-500 to-rose-500",
    },
    {
      href: "/khatma",
      title: "ختماتي",
      description: "تقدم ختمتك وسلسلة قراءتك اليومية",
      icon: (
        <svg className={iconProps} fill="currentColor" viewBox="0 0 24 24">
          <path d="M13.5.67s.74 2.65.74 4.8c0 2.06-1.35 3.73-3.41 3.73-2.07 0-3.63-1.67-3.63-3.73l.03-.36C5.21 7.51 4 10.62 4 14c0 4.42 3.58 8 8 8s8-3.58 8-8C20 8.61 17.41 3.8 13.5.67z" />
        </svg>
      ),
      color: "from-red-500 to-orange-500",
    },
    {
      href: "/hifz",
      title: "حفظي",
      description: "جدول مراجعة ذكي 1-3-7-14-30-60 يوم",
      icon: (
        <svg className={iconProps} fill="currentColor" viewBox="0 0 24 24">
          <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
        </svg>
      ),
      color: "from-fuchsia-600 to-pink-500",
    },
    {
      href: "/bookmarks",
      title: "علاماتي",
      description: "آياتك المهمة للعودة إليها بسرعة",
      icon: (
        <svg className={iconProps} fill="currentColor" viewBox="0 0 24 24">
          <path d="M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2z" />
        </svg>
      ),
      color: "from-pink-600 to-rose-500",
      badge: bookmarkCount > 0 ? String(bookmarkCount) : undefined,
    },
    {
      href: "/search",
      title: "البحث",
      description: "ابحث عن أي كلمة أو آية في القرآن",
      icon: (
        <svg className={iconProps} fill="currentColor" viewBox="0 0 24 24">
          <path d="M15.5 14h-.79l-.28-.27a6.471 6.471 0 001.48-5.34c-.47-2.78-2.79-5-5.59-5.34a6.505 6.505 0 00-7.27 7.27c.34 2.8 2.56 5.12 5.34 5.59a6.471 6.471 0 005.34-1.48l.27.28v.79l4.25 4.25c.41.41 1.08.41 1.49 0 .41-.41.41-1.08 0-1.49L15.5 14zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" />
        </svg>
      ),
      color: "from-lime-600 to-green-500",
    },
    {
      href: "/tests",
      title: "الاختبارات",
      description: "تجويد وتلاوة بالصوت لتقييم نفسك",
      icon: (
        <svg className={iconProps} fill="currentColor" viewBox="0 0 24 24">
          <path d="M9 16.2l-3.5-3.5a.984.984 0 00-1.4 0 .984.984 0 000 1.4l4.19 4.19c.39.39 1.02.39 1.41 0L20.3 7.7a.984.984 0 000-1.4.984.984 0 00-1.4 0L9 16.2z" />
        </svg>
      ),
      color: "from-green-600 to-emerald-500",
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-4 pt-4 pb-6">
      {/* ترويسة مضغوطة: الأيقونات تظهر مباشرة عند فتح التطبيق (بلا آية يومية ولا تاريخ في المقدمة) */}
      <div className="flex items-center justify-between gap-3 mb-4 fade-in">
        <div className="flex items-center gap-3 min-w-0">
          <img src="/quran123.png" alt="القرآن الكريم" className="w-12 h-12 rounded-2xl shadow-md shrink-0" />
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-[var(--primary-dark)] leading-tight" style={{ fontFamily: "var(--font-quran)" }}>
              القرآن الكريم
            </h1>
            <p className="text-[var(--gold-dark)] text-xs font-medium">مصحف المدينة النبوية</p>
          </div>
        </div>
        <FontControls compact />
      </div>

      {/* مربعات المحتوى */}
      <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3 fade-in">
        {features.map((f) => (
          <Link
            key={f.href}
            href={f.href}
            className={`group relative aspect-square rounded-[1.4rem] bg-gradient-to-br ${f.color} text-white shadow-md hover:shadow-xl transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97] overflow-hidden flex flex-col items-center justify-center text-center p-2 sm:p-3 gap-1.5`}
            aria-label={f.title}
          >
            <span className="drop-shadow-sm group-hover:scale-110 transition-transform">{f.icon}</span>
            <span className="text-[13px] sm:text-base font-bold leading-tight">{f.title}</span>
            <span className="hidden sm:block text-[10px] lg:text-[11px] leading-snug opacity-90 line-clamp-2">{f.description}</span>
            {f.badge && (
              <span className="absolute top-2 left-2 bg-white text-[var(--danger)] text-[10px] font-black rounded-full min-w-[20px] h-5 px-1.5 flex items-center justify-center shadow">
                {f.badge}
              </span>
            )}
          </Link>
        ))}
      </div>

      {lastRead && (
        <Link
          href={`/page/${lastRead.page}`}
          className="block mt-4 bg-gradient-to-l from-[var(--primary-dark)] to-[var(--primary)] text-white rounded-2xl p-4 hover:shadow-xl transition-shadow fade-in"
        >
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-white/20 flex items-center justify-center backdrop-blur shrink-0">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M10 1L4 6v2h2v4h4V8h2l6-5-4-4-4 2V1zm4 10l-6 5 4 4 4-2v1l6-5-4-4-4 2v-1z" />
                </svg>
              </div>
              <div>
                <p className="text-[11px] opacity-90">متابعة القراءة</p>
                <p className="font-bold">{lastRead.surahName} — صفحة {lastRead.page}</p>
              </div>
            </div>
            <span className="text-white/90 text-sm">اضغط للمتابعة ←</span>
          </div>
        </Link>
      )}

      <div className="mt-6 bg-[var(--card)] border border-[var(--border)] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-[var(--primary-dark)]">التحكم بالخط</p>
          <p className="text-[11px] text-[var(--text-muted)] mt-0.5">كبّر أو صغّر خط المصحف والتلاوة والأذكار — يُحفظ حجمك تلقائياً</p>
        </div>
        <FontControls />
      </div>

      <div className="mt-8 text-center">
        <p className="text-xs text-[var(--text-muted)] italic">
          ﴿ إِنَّ هَٰذَا الْقُرْآنَ يَهْدِي لِلَّتِي هِيَ أَقْوَمُ ﴾
        </p>
        <p className="text-[10px] text-[var(--text-muted)] opacity-60 mt-1">سورة الإسراء - آية 9</p>
      </div>
    </div>
  );
}
