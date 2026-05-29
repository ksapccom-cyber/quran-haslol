"use client";

import Link from "next/link";
import { surahs } from "@/data/surahs";

interface DailySurah {
  id: number;
  reason: string;
  when: string;
  color: string;
}

const dailySurahs: DailySurah[] = [
  { id: 1, reason: "الفاتحة - أم الكتاب، تُقرأ في كل صلاة", when: "يومياً", color: "from-amber-500 to-orange-500" },
  { id: 2, reason: "البقرة - لطرد الشيطان من البيت", when: "كل ٣ أيام", color: "from-emerald-500 to-teal-500" },
  { id: 18, reason: "الكهف - حفظ من فتنة الدجال ونور بين الجمعتين", when: "يوم الجمعة", color: "from-yellow-400 to-amber-500" },
  { id: 32, reason: "السجدة - سنة قراءتها فجر الجمعة", when: "فجر الجمعة", color: "from-cyan-500 to-blue-500" },
  { id: 36, reason: "يس - قلب القرآن، تُقرأ عند الموتى وفي الصباح", when: "يومياً / صباحاً", color: "from-green-500 to-emerald-600" },
  { id: 55, reason: "الرحمن - عروس القرآن وذكر النعم", when: "أسبوعياً", color: "from-pink-500 to-rose-500" },
  { id: 56, reason: "الواقعة - من قرأها كل ليلة لم تصبه فاقة", when: "كل ليلة", color: "from-indigo-500 to-purple-500" },
  { id: 67, reason: "الملك - تشفع لصاحبها في القبر (المنجية)", when: "كل ليلة قبل النوم", color: "from-violet-500 to-purple-600" },
  { id: 76, reason: "الإنسان - سنة قراءتها فجر الجمعة", when: "فجر الجمعة", color: "from-blue-500 to-indigo-500" },
  { id: 112, reason: "الإخلاص - تعدل ثلث القرآن، تقرأ صباحاً ومساءً", when: "٣ مرات صباحاً ومساءً", color: "from-yellow-500 to-amber-500" },
  { id: 113, reason: "الفلق - من المعوذتين للحفظ من الشرور", when: "٣ مرات صباحاً ومساءً", color: "from-orange-500 to-red-500" },
  { id: 114, reason: "الناس - من المعوذتين للحفظ من شر الوسواس", when: "٣ مرات صباحاً ومساءً", color: "from-red-500 to-pink-500" },
];

const tags = [
  "كل يوم: الفاتحة والمعوذات وآية الكرسي",
  "ليلة الجمعة وصباحها: الكهف",
  "قبل النوم: الملك والسجدة",
  "صباحاً ومساءً: الإخلاص والفلق والناس ثلاثاً",
];

export default function DailyPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      <div className="text-center mb-6 fade-in">
        <div className="inline-flex items-center gap-2 bg-[var(--gold-light)] text-[var(--gold-dark)] px-4 py-1 rounded-full text-xs font-medium mb-3">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M9 11H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2zm2-7h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20a2 2 0 002 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V9h14v11z" />
          </svg>
          السور الدائمة واليومية
        </div>
        <h1 className="text-3xl font-bold text-[var(--primary-dark)]">السور الدائمة</h1>
        <p className="text-[var(--text-muted)] text-sm mt-1">سور يُسن قراءتها يومياً وأسبوعياً وعند المساء والصباح</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {dailySurahs.map((d) => {
          const surah = surahs.find((s) => s.id === d.id);
          if (!surah) return null;
          return (
            <Link
              key={d.id}
              href={`/surah/${d.id}`}
              className="group relative bg-[var(--card)] border border-[var(--border)] rounded-2xl p-5 hover:shadow-xl transition-all duration-300 hover:-translate-y-1 overflow-hidden"
            >
              <div className={`absolute -top-12 -left-12 w-32 h-32 rounded-full bg-gradient-to-br ${d.color} opacity-10 group-hover:opacity-20 transition-opacity`} />
              <div className="relative">
                <div className="flex items-start justify-between mb-3 gap-2 flex-wrap">
                  <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[var(--gold-light)] text-[var(--gold-dark)] font-bold text-sm">
                    {d.id}
                  </span>
                  <span className="text-[10px] font-bold bg-[var(--gold-light)] text-[var(--gold-dark)] px-2 py-1 rounded-full">
                    {d.when}
                  </span>
                </div>
                <h3 className="text-2xl font-bold text-[var(--primary-dark)] mb-1">{surah.name}</h3>
                <p className="text-xs text-[var(--text-muted)] mb-3">
                  {surah.type} • {surah.totalVerses} آية • صفحة {surah.startPage}
                </p>
                <p className="text-sm text-[var(--foreground)] leading-relaxed border-r-2 border-[var(--gold)] pr-2">
                  {d.reason}
                </p>
                <div className="mt-4 flex items-center justify-between">
                  <span className="text-xs text-[var(--primary)] font-medium group-hover:underline">
                    استمع وتصفح ←
                  </span>
                  <Link
                    href={`/page/${surah.startPage}`}
                    onClick={(e) => e.stopPropagation()}
                    className="text-[10px] text-[var(--gold-dark)] hover:underline"
                  >
                    في المصحف
                  </Link>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="mt-8 bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6">
        <h3 className="text-lg font-bold text-[var(--primary-dark)] mb-3 flex items-center gap-2">
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z" />
          </svg>
          أوقات مستحبة للقراءة
        </h3>
        <ul className="space-y-2 text-sm text-[var(--foreground)]">
          {tags.map((t, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="w-2 h-2 rounded-full bg-[var(--gold)] mt-2 shrink-0" />
              <span>{t}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
