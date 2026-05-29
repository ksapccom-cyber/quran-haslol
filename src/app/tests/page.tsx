"use client";

import { useState } from "react";
import TajweedTest from "@/components/TajweedTest";
import SpeechTest from "@/components/SpeechTest";

type TestType = "tajweed" | "speech";

export default function TestsPage() {
  const [activeTest, setActiveTest] = useState<TestType>("tajweed");

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      <div className="text-center mb-6 fade-in">
        <div className="inline-flex items-center gap-2 bg-[var(--gold-light)] text-[var(--gold-dark)] px-4 py-1 rounded-full text-xs font-medium mb-3">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
            <path d="M9 16.2l-3.5-3.5a.984.984 0 00-1.4 0 .984.984 0 000 1.4l4.19 4.19c.39.39 1.02.39 1.41 0L20.3 7.7a.984.984 0 000-1.4.984.984 0 00-1.4 0L9 16.2z" />
          </svg>
          الاختبارات
        </div>
        <h1 className="text-3xl font-bold text-[var(--primary-dark)]">اختبر معلوماتك</h1>
        <p className="text-[var(--text-muted)] text-sm mt-1">اختبار التجويد والتلاوة بالصوت</p>
      </div>

      <div className="flex gap-2 bg-[var(--card-hover)] rounded-2xl p-1.5 mb-6 justify-center max-w-md mx-auto">
        {[
          { id: "tajweed" as TestType, label: "اختبار التجويد" },
          { id: "speech" as TestType, label: "تلاوة بالصوت" },
        ].map((t) => (
          <button
            type="button"
            key={t.id}
            onClick={() => setActiveTest(t.id)}
            className={`flex-1 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
              activeTest === t.id
                ? "bg-[var(--primary)] text-white shadow-lg"
                : "text-[var(--text-muted)] hover:bg-[var(--card)]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTest === "tajweed" && <TajweedTest />}
      {activeTest === "speech" && <SpeechTest />}
    </div>
  );
}
