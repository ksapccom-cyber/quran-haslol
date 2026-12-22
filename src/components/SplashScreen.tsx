"use client";

import { useState, useEffect, useCallback } from "react";

function safeSessionGet(key: string): string | null {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSessionSet(key: string, value: string) {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    /* تجاهل: وضع التصفح الخاص في iOS قد يمنع التخزين */
  }
}

export default function SplashScreen() {
  // نبدأ مخفية دائماً: المحتوى مرئي فوراً حتى قبل اكتمال التحميل،
  // ولا تظهر الشاشة إلا بعد التأكد في العميل أنها لم تُعرض في هذه الجلسة.
  // هذا يمنع تعليق التطبيق على شاشة البداية في آيفون عند بطء التحميل أو فشل JS.
  const [show, setShow] = useState(false);
  const [fading, setFading] = useState(false);

  const hide = useCallback(() => {
    setFading(true);
    setTimeout(() => setShow(false), 300);
    safeSessionSet("splash_shown", "1");
  }, []);

  useEffect(() => {
    if (safeSessionGet("splash_shown")) return;
    setShow(true);
    // إخفاء سريع + مؤقت أمان إجباري (الأنيميشن CSS وحده يخفيها حتى بلا JS)
    const timer = setTimeout(hide, 1600);
    const failsafe = setTimeout(() => setShow(false), 3000);
    return () => {
      clearTimeout(timer);
      clearTimeout(failsafe);
    };
  }, [hide]);

  // ملاحظة: لا نقفل تمرير body هنا أبداً — قفل التمرير قد يعلق ويعطّل السكرول في iOS.

  if (!show) return null;

  return (
    <div
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center splash-autohide ${fading ? "splash-fade" : ""}`}
      style={{
        background: "linear-gradient(160deg, #1b4332 0%, #2d6a4f 40%, #40916c 100%)",
        direction: "rtl",
        height: "100dvh",
        paddingTop: "env(safe-area-inset-top)",
        paddingBottom: "env(safe-area-inset-bottom)",
        touchAction: "none",
        overscrollBehavior: "none",
      }}
      onClick={hide}
    >
      <div className="relative mb-8">
        <div className="w-28 h-28 rounded-2xl bg-white/10 backdrop-blur flex items-center justify-center shadow-2xl border border-white/20 overflow-hidden">
          <img src="/quran123.png" alt="القرآن الكريم" className="w-full h-full object-cover" />
        </div>
      </div>

      <h1 className="text-4xl font-bold text-white/90 mb-2" style={{ fontFamily: "serif" }}>
        القرآن الكريم
      </h1>
      <p className="text-[#c9a96e] text-sm mb-2 opacity-80">
        مصحف المدينة النبوية
      </p>

      <div className="mt-4 text-center text-white/40 text-xs">
        <p>وقف لله تعالى</p>
        <p className="mt-0.5">محمد بن هشلول ووالديه ومن ساهم في تطويره ونشره</p>
      </div>

      <div className="mt-10">
        <svg className="animate-spin h-8 w-8 text-white/60" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" fill="none" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      </div>

      <button
        type="button"
        onClick={hide}
        className="mt-8 text-white/60 text-xs underline underline-offset-4"
      >
        اضغط للتخطي
      </button>
    </div>
  );
}

export function SplashScreenWrapper() {
  return <SplashScreen />;
}
