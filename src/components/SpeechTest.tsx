"use client";

import { useState, useRef, useEffect } from "react";
import { getRandomTest } from "@/lib/hifdh";
import { normalizeArabic, fetchSurah } from "@/lib/quran-api";
import { surahs } from "@/data/surahs";

interface SavedTest {
  id: string;
  date: number;
  surahId: number;
  surahName: string;
  fromVerse: number;
  toVerse: number;
  total: number;
  correct: number;
  percentage: number;
  details: { surah: number; verse: number; words: string[]; correct: boolean[]; percentage: number }[];
}

const HISTORY_KEY = "speech_test_history";

// سؤال تلاوة = آية كاملة تُعرض بالكامل ليتلوها المستخدم
function makeQuestion(surahId: number, verseNumber: number, text: string): TestItem | null {
  const clean = text.trim();
  if (clean.split(/\s+/).filter(Boolean).length < 1) return null;
  return { surah: surahId, verse: verseNumber, text: clean };
}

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

// هل تطابق كلمتان منطوقتان (بعد التطبيع)؟
function wordsMatch(a: string, b: string): boolean {
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.length >= 3 && b.length >= 3 && (a.includes(b) || b.includes(a))) return true;
  return similarity(a, b) >= 0.75;
}

// تقييم التلاوة: لكل كلمة في الآية، هل نُطقت بشكل صحيح ضمن ما سُمع؟
function gradeRecitation(expectedWords: string[], spokenVariants: string[]): boolean[] {
  const spokenTokens: string[] = [];
  for (const v of spokenVariants) {
    for (const tok of normalizeForSpeech(v).split(" ")) {
      if (tok) spokenTokens.push(tok);
    }
  }
  return expectedWords.map((w) => {
    const ew = normalizeForSpeech(w);
    if (!ew) return true; // كلمة بلا حروف عربية (رمز) تُحسب صحيحة
    return spokenTokens.some((st) => wordsMatch(ew, st));
  });
}

interface TestItem {
  surah: number;
  verse: number;
  text: string;
}

interface QResult {
  q: TestItem;
  words: string[];
  correct: boolean[];
  percentage: number;
  spoken: string;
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
  const [results, setResults] = useState<QResult[]>([]);
  const [count, setCount] = useState(5);
  const [selectedSurah, setSelectedSurah] = useState(0);
  const [surahSearch, setSurahSearch] = useState("");
  const [showSurahPicker, setShowSurahPicker] = useState(false);
  const [fromVerse, setFromVerse] = useState(0);
  const [toVerse, setToVerse] = useState(0);
  const [loading, setLoading] = useState(false);
  const [savedTests, setSavedTests] = useState<SavedTest[]>([]);
  const [viewingSaved, setViewingSaved] = useState<SavedTest | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const variantsRef = useRef<string[]>([]);
  const evaluatedRef = useRef(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      if (raw) setSavedTests(JSON.parse(raw));
    } catch { /* silent */ }
  }, []);

  const selectedSurahObj = surahs.find((s) => s.id === selectedSurah);
  const filteredSurahs = surahSearch.trim()
    ? surahs.filter((s) => s.name.includes(surahSearch.trim()) || s.transliteration.toLowerCase().includes(surahSearch.trim().toLowerCase()))
    : surahs;

  const startTest = async () => {
    setLoading(true);
    let items: TestItem[] = [];
    try {
      if (selectedSurah > 0) {
        const data = await fetchSurah(selectedSurah);
        let verses = data.verses;
        const from = fromVerse > 0 ? fromVerse : 1;
        const to = toVerse > 0 ? toVerse : verses.length;
        verses = verses.filter((v) => v.number >= from && v.number <= to);
        const chosen = [...verses].sort(() => Math.random() - 0.5).slice(0, count);
        chosen.sort((a, b) => a.number - b.number);
        items = chosen
          .map((v) => makeQuestion(selectedSurah, v.number, v.text))
          .filter((x): x is TestItem => x !== null);
      } else {
        items = getRandomTest(count).map((it) => ({ surah: it.surah, verse: it.verse, text: it.partial }));
      }
    } catch {
      items = getRandomTest(count).map((it) => ({ surah: it.surah, verse: it.verse, text: it.partial }));
    }
    if (items.length === 0) {
      setLoading(false);
      alert("تعذر إنشاء أسئلة لهذا النطاق. جرّب سورة أخرى أو نطاق آيات مختلف.");
      return;
    }
    setQuestions(items);
    setCurrentQ(0);
    setResults([]);
    setStep("test");
    setLoading(false);
  };

  const saveTest = (finalResults: QResult[]) => {
    if (finalResults.length === 0) return;
    const total = finalResults.reduce((s, r) => s + r.words.length, 0);
    const correct = finalResults.reduce((s, r) => s + r.correct.filter(Boolean).length, 0);
    const test: SavedTest = {
      id: String(Date.now()),
      date: Date.now(),
      surahId: selectedSurah,
      surahName: selectedSurahObj?.name || "سور متنوعة",
      fromVerse,
      toVerse,
      total,
      correct,
      percentage: total > 0 ? Math.round((correct / total) * 100) : 0,
      details: finalResults.map((r) => ({ surah: r.q.surah, verse: r.q.verse, words: r.words, correct: r.correct, percentage: r.percentage })),
    };
    setSavedTests((prev) => {
      const next = [test, ...prev].slice(0, 30);
      try { localStorage.setItem(HISTORY_KEY, JSON.stringify(next)); } catch { /* silent */ }
      return next;
    });
  };

  const deleteSaved = (id: string) => {
    setSavedTests((prev) => {
      const next = prev.filter((t) => t.id !== id);
      try { localStorage.setItem(HISTORY_KEY, JSON.stringify(next)); } catch { /* silent */ }
      return next;
    });
  };

  const formatDate = (ts: number) => {
    try {
      return new Date(ts).toLocaleString("ar-SA", { dateStyle: "medium", timeStyle: "short" });
    } catch {
      return "";
    }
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
    const words = q.text.trim().split(/\s+/).filter(Boolean);
    const correct = gradeRecitation(words, variants);
    const correctCount = correct.filter(Boolean).length;
    const percentage = words.length > 0 ? Math.round((correctCount / words.length) * 100) : 0;
    const spoken = variants[0] || "";
    setResults((prev) => [...prev, { q, words, correct, percentage, spoken }]);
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
      saveTest(results);
      setStep("result");
    }
  };

  // عرض الآية مع تلوين كل كلمة: أخضر صحيحة، أحمر خطأ/لم تُنطق
  const renderGraded = (words: string[], correct: boolean[]) => (
    <span>
      {words.map((w, i) => (
        <span key={i} className={correct[i] ? "text-[var(--success)]" : "text-[var(--danger)] underline decoration-wavy decoration-[var(--danger)]"}>
          {w}{i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </span>
  );

  if (step === "result") {
    const totalWords = results.reduce((s, r) => s + r.words.length, 0);
    const correctWords = results.reduce((s, r) => s + r.correct.filter(Boolean).length, 0);
    const percentage = totalWords > 0 ? Math.round((correctWords / totalWords) * 100) : 0;

    return (
      <div className="bg-[var(--card)] rounded-2xl border border-[var(--border)] p-6 md:p-8 text-center fade-in">
        <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 ${
          percentage >= 80 ? "bg-[var(--success)]/10 text-[var(--success)]" :
          percentage >= 50 ? "bg-[var(--gold-light)] text-[var(--gold-dark)]" :
          "bg-[var(--danger)]/10 text-[var(--danger)]"
        }`}>
          <svg className="w-10 h-10" fill="currentColor" viewBox="0 0 24 24">
            <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-[var(--primary-dark)] mb-2">دقة التلاوة</h2>
        <p className="text-5xl font-bold text-[var(--primary)] mb-1">{percentage}%</p>
        <p className="text-[var(--text-muted)] mb-3">{correctWords} كلمة صحيحة من {totalWords}</p>
        <div className="flex items-center justify-center gap-4 text-xs mb-1">
          <span className="inline-flex items-center gap-1 text-[var(--success)]"><span className="w-3 h-3 rounded-full bg-[var(--success)]" /> صحيحة</span>
          <span className="inline-flex items-center gap-1 text-[var(--danger)]"><span className="w-3 h-3 rounded-full bg-[var(--danger)]" /> خطأ / لم تُنطق</span>
        </div>
        <p className="text-xs text-[var(--success)] mb-6 inline-flex items-center gap-1">
          <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M17 3H5c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2z" /></svg>
          تم حفظ الاختبار في سجلّك
        </p>
        <div className="text-right space-y-3 mb-6 max-h-72 overflow-y-auto">
          {results.map((r, i) => (
            <div key={i} className="p-3 bg-[var(--card-hover)] rounded-lg text-sm">
              <div className="flex items-center justify-between mb-1">
                <p className="text-xs text-[var(--text-muted)]">سورة {surahs.find((s) => s.id === r.q.surah)?.name} آية {r.q.verse}</p>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${r.percentage >= 80 ? "bg-[var(--success)]/15 text-[var(--success)]" : r.percentage >= 50 ? "bg-[var(--gold-light)] text-[var(--gold-dark)]" : "bg-[var(--danger)]/15 text-[var(--danger)]"}`}>{r.percentage}%</span>
              </div>
              <p className="quran-text text-xl leading-loose">{renderGraded(r.words, r.correct)}</p>
            </div>
          ))}
        </div>
        <button type="button" onClick={() => { setResults([]); setStep("setup"); }} className="px-8 py-3 bg-[var(--primary)] text-white rounded-xl font-medium hover:bg-[var(--primary-light)]">اختبار جديد</button>
      </div>
    );
  }

  if (step === "setup") {
    return (
      <div className="space-y-4 fade-in">
        <div className="bg-[var(--card)] rounded-2xl border border-[var(--border)] p-6 md:p-8 text-center">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[var(--primary)] to-[var(--primary-dark)] text-white flex items-center justify-center mx-auto mb-4 shadow-md">
            <svg className="w-10 h-10" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 14a4 4 0 004-4V6a4 4 0 00-8 0v4a4 4 0 004 4zm5-4a5 5 0 01-10 0H5a7 7 0 0014 0h-2zM11 18.93V22h2v-3.07A8.001 8.001 0 0020 11h-2a6 6 0 01-12 0H4a8.001 8.001 0 007 7.93z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-[var(--primary-dark)] mb-2">اختبار التلاوة بالصوت</h2>
          <p className="text-[var(--text-muted)] mb-6">اختر سورة (أو سورة وآيات محددة)، تُعرض الآيات كاملة لتتلوها بصوتك، ثم نقيس دقة تلاوتك ونلوّن الكلمات الصحيحة بالأخضر والخطأ بالأحمر.</p>

          {/* اختيار السورة بالبحث */}
          <div className="text-right mb-4">
            <label className="text-sm text-[var(--foreground)] block mb-1">السورة:</label>
            <button
              type="button"
              onClick={() => setShowSurahPicker((v) => !v)}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--card)] text-sm text-[var(--foreground)] hover:bg-[var(--card-hover)]"
            >
              <span>{selectedSurah > 0 ? `${selectedSurahObj?.id}. ${selectedSurahObj?.name}` : "جميع السور (عشوائي)"}</span>
              <svg className="w-4 h-4 text-[var(--text-muted)]" fill="currentColor" viewBox="0 0 24 24"><path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z" /></svg>
            </button>

            {showSurahPicker && (
              <div className="mt-2 bg-[var(--card)] border border-[var(--border)] rounded-xl p-3 max-h-72 overflow-y-auto">
                <input
                  type="text"
                  value={surahSearch}
                  onChange={(e) => setSurahSearch(e.target.value)}
                  placeholder="ابحث عن سورة بالاسم..."
                  className="w-full px-3 py-2 mb-2 rounded-lg border border-[var(--border)] bg-[var(--card)] text-sm text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => { setSelectedSurah(0); setFromVerse(0); setToVerse(0); setShowSurahPicker(false); setSurahSearch(""); }}
                  className={`w-full text-right px-3 py-2 rounded-lg text-sm mb-1 ${selectedSurah === 0 ? "bg-[var(--primary)] text-white" : "hover:bg-[var(--gold-light)] text-[var(--foreground)]"}`}
                >
                  جميع السور (عشوائي)
                </button>
                <div className="grid grid-cols-2 gap-1">
                  {filteredSurahs.map((s) => (
                    <button
                      type="button"
                      key={s.id}
                      onClick={() => { setSelectedSurah(s.id); setFromVerse(0); setToVerse(0); setShowSurahPicker(false); setSurahSearch(""); }}
                      className={`px-3 py-2 rounded-lg text-sm text-right flex items-center gap-2 ${s.id === selectedSurah ? "bg-[var(--primary)] text-white" : "hover:bg-[var(--gold-light)] text-[var(--foreground)]"}`}
                    >
                      <span className={`shrink-0 w-6 h-6 rounded-full text-[10px] flex items-center justify-center ${s.id === selectedSurah ? "bg-white text-[var(--primary)]" : "bg-[var(--gold-light)] text-[var(--gold-dark)]"}`}>{s.id}</span>
                      <span className="truncate">{s.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* نطاق الآيات عند اختيار سورة */}
          {selectedSurah > 0 && selectedSurahObj && (
            <div className="text-right mb-4">
              <label className="text-sm text-[var(--foreground)] block mb-1">نطاق الآيات (اختياري — من {1} إلى {selectedSurahObj.totalVerses}):</label>
              <div className="flex items-center gap-2">
                <input
                  type="number" min={1} max={selectedSurahObj.totalVerses}
                  value={fromVerse || ""}
                  onChange={(e) => setFromVerse(Math.max(0, parseInt(e.target.value) || 0))}
                  placeholder="من آية"
                  className="flex-1 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--card)] text-sm text-[var(--foreground)]"
                  aria-label="من آية"
                />
                <span className="text-[var(--text-muted)] text-sm">—</span>
                <input
                  type="number" min={1} max={selectedSurahObj.totalVerses}
                  value={toVerse || ""}
                  onChange={(e) => setToVerse(Math.max(0, parseInt(e.target.value) || 0))}
                  placeholder="إلى آية"
                  className="flex-1 px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--card)] text-sm text-[var(--foreground)]"
                  aria-label="إلى آية"
                />
              </div>
            </div>
          )}

          <div className="text-right mb-6">
            <label htmlFor="qCount" className="text-sm text-[var(--foreground)] block mb-1">عدد الأسئلة:</label>
            <select id="qCount" value={count} onChange={(e) => setCount(parseInt(e.target.value))} className="px-3 py-2 border border-[var(--border)] rounded-lg text-sm bg-[var(--card)] text-[var(--foreground)]">
              {[3, 5, 10, 15, 20].map((n) => (<option key={n} value={n}>{n}</option>))}
            </select>
          </div>

          <button type="button" onClick={startTest} disabled={loading} className="px-8 py-3 bg-[var(--primary)] text-white rounded-xl font-medium hover:bg-[var(--primary-light)] disabled:opacity-50">
            {loading ? "جاري التحميل..." : "ابدأ الاختبار"}
          </button>
        </div>

        {/* الاختبارات المحفوظة */}
        {savedTests.length > 0 && (
          <div className="bg-[var(--card)] rounded-2xl border border-[var(--border)] p-4 md:p-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-[var(--primary-dark)] flex items-center gap-2">
                <svg className="w-4 h-4 text-[var(--gold-dark)]" fill="currentColor" viewBox="0 0 24 24"><path d="M13 3a9 9 0 00-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42A8.954 8.954 0 0013 21a9 9 0 000-18zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z" /></svg>
                الاختبارات المحفوظة ({savedTests.length})
              </h3>
            </div>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {savedTests.map((t) => (
                <div key={t.id} className="flex items-center gap-2 p-3 bg-[var(--card-hover)] rounded-lg">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[var(--foreground)] truncate">{t.surahName}{t.fromVerse > 0 ? ` (${t.fromVerse}-${t.toVerse || "آخر"})` : ""}</p>
                    <p className="text-[10px] text-[var(--text-muted)]">{formatDate(t.date)}</p>
                  </div>
                  <span className={`text-xs font-bold px-2 py-1 rounded-full ${t.percentage >= 80 ? "bg-[var(--success)]/15 text-[var(--success)]" : t.percentage >= 50 ? "bg-[var(--gold-light)] text-[var(--gold-dark)]" : "bg-[var(--danger)]/15 text-[var(--danger)]"}`}>
                    {t.correct}/{t.total} • {t.percentage}%
                  </span>
                  <button type="button" onClick={() => setViewingSaved(t)} className="text-xs px-2 py-1 rounded-lg bg-[var(--card)] text-[var(--primary)] hover:bg-[var(--gold-light)]">عرض</button>
                  <button type="button" onClick={() => deleteSaved(t.id)} className="w-7 h-7 rounded-lg bg-[var(--card)] text-[var(--text-muted)] hover:text-[var(--danger)] flex items-center justify-center" aria-label="حذف">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" /></svg>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* عارض اختبار محفوظ */}
        {viewingSaved && (
          <div className="fixed inset-0 bg-black/40 z-50 flex items-end md:items-center justify-center p-4" onClick={() => setViewingSaved(null)}>
            <div className="bg-[var(--card)] rounded-2xl w-full max-w-lg max-h-[80vh] overflow-y-auto p-6 shadow-xl border border-[var(--border)]" onClick={(e) => e.stopPropagation()}>
              <div className="flex justify-between items-start mb-4">
                <div>
                  <p className="font-bold text-[var(--primary-dark)]">{viewingSaved.surahName}</p>
                  <p className="text-xs text-[var(--text-muted)]">{formatDate(viewingSaved.date)} • {viewingSaved.correct}/{viewingSaved.total} ({viewingSaved.percentage}%)</p>
                </div>
                <button type="button" onClick={() => setViewingSaved(null)} className="text-[var(--text-muted)] hover:text-[var(--foreground)] w-8 h-8 rounded-full hover:bg-[var(--card-hover)] flex items-center justify-center" aria-label="إغلاق">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" /></svg>
                </button>
              </div>
              <div className="space-y-2">
                {viewingSaved.details.map((d, i) => (
                  <div key={i} className="p-3 bg-[var(--card-hover)] rounded-lg text-sm">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-xs text-[var(--text-muted)]">سورة {surahs.find((s) => s.id === d.surah)?.name} آية {d.verse}</p>
                      <span className="text-[10px] font-bold text-[var(--text-muted)]">{d.percentage}%</span>
                    </div>
                    <p className="quran-text text-xl leading-loose">{renderGraded(d.words, d.correct)}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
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

      <div className="quran-text text-2xl md:text-3xl text-center mb-6 p-6 bg-[var(--gold-light)] rounded-xl leading-[2.5]">
        {hasResult
          ? renderGraded(lastResult.words, lastResult.correct)
          : <span>{q.text}</span>}
      </div>

      {!hasResult && (
        <div className="text-center mb-6">
          <p className="text-sm text-[var(--text-muted)] mb-3">اقرأ الآية كاملةً بصوتك، ثم اضغط «تم» لقياس دقة تلاوتك</p>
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
          <div className="mb-3">
            <p className={`text-3xl font-bold ${lastResult.percentage >= 80 ? "text-[var(--success)]" : lastResult.percentage >= 50 ? "text-[var(--gold-dark)]" : "text-[var(--danger)]"}`}>
              {lastResult.percentage}%
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              {lastResult.correct.filter(Boolean).length} كلمة صحيحة من {lastResult.words.length}
            </p>
          </div>
          <div className="flex items-center justify-center gap-4 text-xs mb-4">
            <span className="inline-flex items-center gap-1 text-[var(--success)]"><span className="w-3 h-3 rounded-full bg-[var(--success)]" /> صحيحة</span>
            <span className="inline-flex items-center gap-1 text-[var(--danger)]"><span className="w-3 h-3 rounded-full bg-[var(--danger)]" /> خطأ / لم تُنطق</span>
          </div>
          <div className="flex justify-center gap-3">
            <button type="button" onClick={retry} className="px-4 py-2 text-sm text-[var(--text-muted)] hover:text-[var(--foreground)]">إعادة التلاوة</button>
            <button type="button" onClick={nextQuestion} className="px-6 py-2 bg-[var(--primary)] text-white rounded-lg text-sm hover:bg-[var(--primary-light)]">
              {currentQ < questions.length - 1 ? "التالي ←" : "عرض النتيجة"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
