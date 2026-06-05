"use client";

import { useState, useRef } from "react";
import { getRandomTest } from "@/lib/hifdh";
import { normalizeArabic } from "@/lib/quran-api";
import { surahs } from "@/data/surahs";

// تطبيع قوي للمقارنة الصوتية: إزالة التشكيل والتطويل وتوحيد الحروف
function normalizeForSpeech(text: string): string {
  return normalizeArabic(text)
    .replace(/ـ/g, "") // تطويل
    .replace(/[^؀-ۿ\s]/g, "") // إبقاء العربية فقط
    .replace(/\s+/g, " ")
    .trim();
}

// مسافة ليفنشتاين لقياس التشابه بين كلمتين منطوقتين
function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const prev = new Array(n + 1);
  const curr = new Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= n; j++) prev[j] = curr[j];
  }
  return prev[n];
}

function similarity(a: string, b: string): number {
  if (!a && !b) return 1;
  const max = Math.max(a.length, b.length);
  if (max === 0) return 1;
  return 1 - levenshtein(a, b) / max;
}

// هل نُطقت الكلمة الناقصة بشكل صحيح ضمن أيٍّ من البدائل المسموعة؟
function isWordSpoken(blank: string, spokenVariants: string[]): boolean {
  const target = normalizeForSpeech(blank);
  if (!target) return false;
  const targetTokens = target.split(" ").filter(Boolean);

  for (const variant of spokenVariants) {
    const spoken = normalizeForSpeech(variant);
    if (!spoken) continue;
    // تطابق مباشر للعبارة كاملة
    if (spoken.includes(target)) return true;
    const spokenTokens = spoken.split(" ").filter(Boolean);
    // كل كلمة من الناقص يجب أن تُطابق كلمة منطوقة بدرجة تشابه عالية
    const allMatched = targetTokens.every((t) =>
      spokenTokens.some((s) => s === t || s.includes(t) || t.includes(s) || similarity(s, t) >= 0.7)
    );
    if (allMatched) return true;
  }
  return false;
}

interface TestItem {
  surah: number;
  verse: number;
  partial: string;
  blanks: string[];
  options: string[][];
}

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognition;
    webkitSpeechRecognition: new () => SpeechRecognition;
  }
}

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

interface SpeechRecognitionEvent {
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionResultList {
  length: number;
  item: (index: number) => SpeechRecognitionResult;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  item: (index: number) => SpeechRecognitionAlternative;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

export default function SpeechTest() {
  const [step, setStep] = useState<"setup" | "test" | "result">("setup");
  const [questions, setQuestions] = useState<TestItem[]>([]);
  const [currentQ, setCurrentQ] = useState(0);
  const [recording, setRecording] = useState(false);
  const [recognizedText, setRecognizedText] = useState("");
  const [results, setResults] = useState<{ q: TestItem; answers: string[]; correct: boolean[] }[]>([]);
  const [count, setCount] = useState(5);
  const [selectedSurah, setSelectedSurah] = useState(0);
  const [loading, setLoading] = useState(false);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const variantsRef = useRef<string[]>([]);
  const evaluatedRef = useRef(false);

  const startTest = async () => {
    setLoading(true);
    let items = getRandomTest(count);
    if (selectedSurah > 0) {
      items = items.filter((q) => q.surah === selectedSurah);
    }
    setQuestions(items);
    setCurrentQ(0);
    setResults([]);
    setStep("test");
    setLoading(false);
  };

  const startRecording = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("المتصفح لا يدعم التعرف على الصوت. استخدم Chrome أو Edge.");
      return;
    }

    const recognition = new SpeechRecognition();
    // وضع متواصل أقرب لمواقع التلاوة مثل ترتيل: يلتقط التلاوة كاملة مع بدائل متعددة
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 5;
    recognition.lang = "ar-SA";

    variantsRef.current = [];
    evaluatedRef.current = false;

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interim = "";
      const finals: string[] = [];
      for (let r = 0; r < event.results.length; r++) {
        const result = event.results[r];
        if (result.isFinal) {
          // اجمع كل البدائل المسموعة لزيادة دقة المطابقة
          for (let a = 0; a < result.length; a++) {
            const t = result[a].transcript;
            if (t && !variantsRef.current.includes(t)) variantsRef.current.push(t);
          }
          finals.push(result[0].transcript);
        } else {
          interim += result[0].transcript;
        }
      }
      const display = (finals.join(" ") + " " + interim).trim();
      if (display) setRecognizedText(display + (interim ? "..." : ""));
    };

    recognition.onerror = (event: { error: string }) => {
      setRecording(false);
      if (event.error !== "no-speech" && event.error !== "aborted") {
        alert("حدث خطأ في التعرف على الصوت. تأكد من السماح بالميكروفون واستخدام Chrome أو Edge.");
      }
    };

    recognition.onend = () => {
      setRecording(false);
      if (!evaluatedRef.current) {
        evaluatedRef.current = true;
        checkAnswers(variantsRef.current);
      }
    };

    recognitionRef.current = recognition;
    setRecording(true);
    setRecognizedText("جاري الاستماع...");
    recognition.start();
  };

  const stopRecording = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setRecording(false);
  };

  const checkAnswers = (variants: string[]) => {
    const q = questions[currentQ];
    if (!q) return;
    const correct: boolean[] = [];
    const answers: string[] = [];

    for (const blank of q.blanks) {
      const found = isWordSpoken(blank, variants);
      correct.push(found);
      answers.push(found ? blank : "");
    }

    setResults((prev) => [...prev, { q, answers, correct }]);
  };

  const retry = () => {
    setRecognizedText("");
    setResults((prev) => prev.slice(0, -1));
  };

  const nextQuestion = () => {
    if (currentQ < questions.length - 1) {
      setCurrentQ(currentQ + 1);
      setRecognizedText("");
    } else {
      setStep("result");
    }
  };

  const renderPartial = (partial: string, showAnswers?: boolean, answers?: string[], correct?: boolean[]) => {
    if (!partial.includes("____")) {
      return <span>{partial}</span>;
    }
    const parts = partial.split("____");
    return (
      <span>
        {parts.map((part, i) => (
          <span key={i}>
            {part}
            {i < parts.length - 1 && (
              showAnswers && answers && correct && i < answers.length ? (
                <span className={correct[i] ? "text-[var(--success)] font-bold" : "text-[var(--danger)] font-bold"}>
                  {correct[i] ? answers[i] : `(${answers[i] || "____"})`}
                </span>
              ) : (
                <span className="border-b-2 border-dotted border-gray-400 px-3 mx-1">____</span>
              )
            )}
          </span>
        ))}
      </span>
    );
  };

  if (step === "setup") {
    const totalBlanks = results.reduce((s, r) => s + r.correct.length, 0);
    const totalCorrect = results.reduce((s, r) => s + r.correct.filter(Boolean).length, 0);
    const percentage = totalBlanks > 0 ? Math.round((totalCorrect / totalBlanks) * 100) : 0;

    return (
      <div className="bg-[var(--card)] rounded-2xl border border-[var(--border)] p-8 text-center fade-in">
        {results.length > 0 ? (
          <>
            <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 ${
              percentage >= 80 ? "bg-[var(--success)]/10 text-[var(--success)]" :
              percentage >= 50 ? "bg-[var(--gold-light)] text-[var(--gold-dark)]" :
              "bg-[var(--danger)]/10 text-[var(--danger)]"
            }`}>
              <svg className="w-10 h-10" fill="currentColor" viewBox="0 0 24 24">
                <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-[var(--primary-dark)] mb-2">النتيجة</h2>
            <p className="text-5xl font-bold text-[var(--primary)] mb-2">{totalCorrect}/{totalBlanks}</p>
            <p className="text-[var(--text-muted)] mb-6">{percentage}% دقة</p>
            <div className="text-right space-y-3 mb-6 max-h-60 overflow-y-auto">
              {results.map((r, i) => (
                <div key={i} className="p-3 bg-[var(--card-hover)] rounded-lg text-sm">
                  <p className="text-xs text-[var(--text-muted)] mb-1">سورة {surahs.find((s) => s.id === r.q.surah)?.name} آية {r.q.verse}</p>
                  <p className="quran-text text-lg">{renderPartial(r.q.partial, true, r.answers, r.correct)}</p>
                </div>
              ))}
            </div>
            <button onClick={() => { setResults([]); setStep("setup"); }} className="px-8 py-3 bg-[var(--primary)] text-white rounded-xl font-medium hover:bg-[var(--primary-light)]">اختبار جديد</button>
          </>
        ) : (
          <>
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[var(--primary)] to-[var(--primary-dark)] text-white flex items-center justify-center mx-auto mb-4 shadow-md">
              <svg className="w-10 h-10" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 14a4 4 0 004-4V6a4 4 0 00-8 0v4a4 4 0 004 4zm5-4a5 5 0 01-10 0H5a7 7 0 0014 0h-2zM11 18.93V22h2v-3.07A8.001 8.001 0 0020 11h-2a6 6 0 01-12 0H4a8.001 8.001 0 007 7.93z" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-[var(--primary-dark)] mb-2">اختبار التلاوة بالصوت</h2>
            <p className="text-[var(--text-muted)] mb-6">ستظهر آيات مع فراغات. اقرأ الكلمة الناقصة بصوتك عبر الميكروفون!</p>
            <div className="mb-4">
              <label className="text-sm text-[var(--foreground)] block mb-1">السورة:</label>
              <select value={selectedSurah} onChange={(e) => setSelectedSurah(parseInt(e.target.value))} className="px-3 py-2 border border-[var(--border)] rounded-lg text-sm bg-[var(--card)] text-[var(--foreground)]">
                <option value={0}>جميع السور</option>
                {surahs.map((s) => (<option key={s.id} value={s.id}>{s.name}</option>))}
              </select>
            </div>
            <div className="mb-6">
              <label className="text-sm text-[var(--foreground)] block mb-1">عدد الأسئلة:</label>
              <select value={count} onChange={(e) => setCount(parseInt(e.target.value))} className="px-3 py-2 border border-[var(--border)] rounded-lg text-sm bg-[var(--card)] text-[var(--foreground)]">
                {[3, 5, 10].map((n) => (<option key={n} value={n}>{n}</option>))}
              </select>
            </div>
            <button onClick={startTest} disabled={loading} className="px-8 py-3 bg-[var(--primary)] text-white rounded-xl font-medium hover:bg-[var(--primary-light)] disabled:opacity-50">
              {loading ? "جاري التحميل..." : "ابدأ الاختبار"}
            </button>
          </>
        )}
      </div>
    );
  }

  const q = questions[currentQ];
  if (!q) return null;

  const lastResult = results.length > 0 ? results[results.length - 1] : null;
  const hasResult = lastResult && results.length === currentQ + 1;

  return (
    <div className="bg-[var(--card)] rounded-2xl border border-[var(--border)] p-6 md:p-8 fade-in">
      <div className="flex items-center justify-between mb-4">
        <span className="text-xs text-[var(--text-muted)]">سؤال {currentQ + 1} من {questions.length}</span>
        <span className="text-xs text-[var(--text-muted)]">سورة {surahs.find((s) => s.id === q.surah)?.name} - آية {q.verse}</span>
      </div>

      <div className="w-full bg-[var(--card-hover)] rounded-full h-1.5 mb-6">
        <div className="bg-[var(--primary)] h-1.5 rounded-full transition-all" style={{ width: `${((currentQ + 1) / questions.length) * 100}%` }} />
      </div>

      <div className="quran-text text-3xl text-center mb-6 p-6 bg-[var(--gold-light)] rounded-xl leading-[2.5]">
        {hasResult
          ? renderPartial(q.partial, true, lastResult.answers, lastResult.correct)
          : renderPartial(q.partial)}
      </div>

      {!hasResult && (
        <div className="text-center mb-6">
          <p className="text-sm text-[var(--text-muted)] mb-3">انطق الكلمة الناقصة بصوتك بوضوح</p>
          {recording ? (
            <div className="flex flex-col items-center gap-3">
              <div className="flex items-center justify-center gap-3">
                <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />
                <span className="text-sm text-[var(--text-muted)]">جاري الاستماع... اقرأ بصوت واضح</span>
                <button onClick={stopRecording} className="px-4 py-2 bg-[var(--primary)] text-white rounded-lg text-sm font-medium">تم، تحقّق</button>
              </div>
              {recognizedText && recognizedText !== "جاري الاستماع..." && (
                <p className="quran-text text-lg bg-[var(--card-hover)] px-4 py-2 rounded-lg text-[var(--foreground)] max-w-full">{recognizedText}</p>
              )}
            </div>
          ) : recognizedText ? (
            <div className="bg-[var(--gold-light)] p-3 rounded-lg">
              <p className="text-xs text-[var(--text-muted)] mb-1">المسموع:</p>
              <p className="text-lg">{recognizedText}</p>
            </div>
          ) : (
            <button onClick={startRecording} className="flex items-center gap-2 mx-auto px-6 py-3 bg-red-500 text-white rounded-xl text-sm font-medium hover:bg-red-600 transition-colors">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 14a4 4 0 004-4V6a4 4 0 00-8 0v4a4 4 0 004 4zm5-4a5 5 0 01-10 0H5a7 7 0 0014 0h-2zM11 18.93V22h2v-3.07A8.001 8.001 0 0020 11h-2a6 6 0 01-12 0H4a8.001 8.001 0 007 7.93z" /></svg>
              اضغط وتحدث
            </button>
          )}
        </div>
      )}

      {hasResult && (
        <div className="text-center mb-4">
          <div className="flex items-center justify-center gap-4 mb-4">
            {lastResult.correct.map((c, i) => (
              <span key={i} className={`text-sm px-3 py-1 rounded-full inline-flex items-center gap-1 ${c ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                  {c ? (
                    <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
                  ) : (
                    <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
                  )}
                </svg>
                {c ? lastResult.answers[i] : q.blanks[i]}
              </span>
            ))}
          </div>
          <div className="flex justify-center gap-3">
            <button onClick={retry} className="px-4 py-2 text-sm text-[var(--text-muted)] hover:text-[var(--foreground)]">إعادة التلاوة</button>
            <button onClick={nextQuestion} className="px-6 py-2 bg-[var(--primary)] text-white rounded-lg text-sm hover:bg-[var(--primary-light)]">
              {currentQ < questions.length - 1 ? "التالي ←" : "عرض النتيجة"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
