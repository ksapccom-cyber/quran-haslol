"use client";

import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function isIOS(): boolean {
  const ua = navigator.userAgent;
  return /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function isStandalone(): boolean {
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export default function PWAInstaller() {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [showIOSHint, setShowIOSHint] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => { /* silent */ });
    }
    // آيفون لا يطلق beforeinstallprompt: نعرض تعليمات التثبيت اليدوي مرة واحدة
    if (isIOS() && !isStandalone() && !localStorage.getItem("pwa_install_dismissed")) {
      setShowIOSHint(true);
    }
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
      if (!localStorage.getItem("pwa_install_dismissed")) {
        setShowPrompt(true);
      }
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const install = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    await installEvent.userChoice;
    setInstallEvent(null);
    setShowPrompt(false);
  };

  const dismiss = () => {
    setShowPrompt(false);
    setShowIOSHint(false);
    try {
      localStorage.setItem("pwa_install_dismissed", "1");
    } catch { /* silent */ }
  };

  if (showIOSHint && !showPrompt) {
    return (
      <div
        className="fixed bottom-4 right-4 left-4 md:left-auto md:right-4 md:max-w-sm z-50 bg-[var(--card)] border border-[var(--border)] rounded-2xl shadow-2xl p-4 fade-in"
        style={{ marginBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="flex items-start gap-3">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[var(--primary)] to-[var(--primary-dark)] flex items-center justify-center shrink-0 text-white">
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
              <path d="M16 1H4c-1.1 0-2 .9-2 2v18c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V3c0-1.1-.9-2-2-2zm0 18H4V5h12v14zM8 15.5l2.5-2.5 2.5 2.5H8z" />
            </svg>
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-sm text-[var(--primary-dark)]">ثبّت التطبيق على الآيفون</h3>
            <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
              اضغط زر <strong>المشاركة</strong> في أسفل سفاري ثم اختر «إضافة إلى الشاشة الرئيسية» ليفتح التطبيق مباشرة بأيقونته
            </p>
            <div className="flex gap-2 mt-3">
              <button type="button" onClick={dismiss} className="flex-1 py-1.5 bg-[var(--card-hover)] text-[var(--foreground)] rounded-lg text-xs font-medium">
                فهمت، شكراً
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!showPrompt) return null;

  return (
    <div
      className="fixed bottom-4 right-4 left-4 md:left-auto md:right-4 md:max-w-sm z-50 bg-[var(--card)] border border-[var(--border)] rounded-2xl shadow-2xl p-4 fade-in"
      style={{ marginBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="flex items-start gap-3">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[var(--primary)] to-[var(--primary-dark)] flex items-center justify-center shrink-0">
          <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
            <path d="M5 20h14v-2H5v2zM19 9h-4V3H9v6H5l7 7 7-7z" />
          </svg>
        </div>
        <div className="flex-1">
          <h3 className="font-bold text-sm text-[var(--primary-dark)]">ثبّت التطبيق</h3>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">للوصول السريع والقراءة بدون إنترنت</p>
          <div className="flex gap-2 mt-3">
            <button type="button" onClick={install} className="flex-1 py-1.5 bg-[var(--primary)] text-white rounded-lg text-xs font-medium">
              تثبيت
            </button>
            <button type="button" onClick={dismiss} className="px-3 py-1.5 bg-[var(--card-hover)] text-[var(--foreground)] rounded-lg text-xs">
              لاحقاً
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
