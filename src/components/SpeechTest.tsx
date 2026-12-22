"use client";

import { useState, useRef, useEffect } from "react";
import { fetchSurah } from "@/lib/quran-api";
import { surahs } from "@/data/surahs";
import { matchPage, splitBasmalaPrefix, mergeVariants, type WordStatus } from "@/lib/recite-check";
import { cue, primeAudio } from "@/lib/recite-feedback";

/* ---------- أنواع البيانات ---------- */

interface VerseItem {
  surahId: number;
  verseNumber: number;
  text: string;
  basmala?: string;
  page: number;
  juz: number;
}

interface PageGroup {
  page: number;
  juz: number;
  verses: VerseItem[];
}

interface VerseGrade {
  verse: VerseItem;
  words: string[];
  correct: boolean[];
  status: WordStatus[];
  isMadd: boolean[];
  percentage: number;
}

interface PageAnalysis {
  page: number;
  juz: number;
  grades: VerseGrade[];
  total: number;
  correct: number;
  wrong: number;
  missing: number;
  maddErrors: number;
  skippedVerses: number[];
  percentage: number;
  spoken: string;
}

interface SavedTest {
  id: string;
  date: number;
  surahId: number;
  surahName: string;
  page?: number;
  fromVerse: number;
  toVerse: number;
  total: number;
  correct: number;
  percentage: number;
  details: { surah: number; verse: number; words: string[]; correct: boolean[]; missing?: boolean[]; percentage: number }[];
}

const HISTORY_KEY = "speech_test_history";

type Step = "setup" | "recite" | "result";
type Phase = "ready" | "recording" | "analyzing" | "graded";

/* ---------- أدوات المطابقة والتنبيه في @/lib/recite-check و @/lib/recite-feedback ---------- */

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/* ---------- أنواع Web Speech API ---------- */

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

/* ---------- المكوّن ---------- */

export default function SpeechTest() {
  const [step, setStep] = useState<Step>("setup");
  const [phase, setPhase] = useState<Phase>("ready");

  // الإعداد
  const [selectedSurah, setSelectedSurah] = useState(2);
  const [surahSearch, setSurahSearch] = useState("");
  const [showSurahPicker, setShowSurahPicker] = useState(false);
  const [fromVerse, setFromVerse] = useState(0);
  const [toVerse, setToVerse] = useState(0);
  const [loading, setLoading] = useState(false);
  const [hideText, setHideText] = useState(false);

  // الصفحات والتلاوة
  const [pages, setPages] = useState<PageGroup[]>([]);
  const [pageIdx, setPageIdx] = useState(0);
  const [recognizedText, setRecognizedText] = useState("");
  const [liveMatch, setLiveMatch] = useState<WordStatus[][] | null>(null);
  const [livePos, setLivePos] = useState<{ verseIdx: number; wordIdx: number; ayah: number; done: number; total: number } | null>(null);
  const [analysis, setAnalysis] = useState<PageAnalysis | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [session, setSession] = useState<PageAnalysis[]>([]);

  // السجل
  const [savedTests, setSavedTests] = useState<SavedTest[]>([]);
  const [viewingSaved, setViewingSaved] = useState<SavedTest | null>(null);

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const variantsRef = useRef<string[]>([]);
  const evaluatedRef = useRef(false);
  const recordingRef = useRef(false);
  const restartCountRef = useRef(0);
  const savedPageRef = useRef<number | null>(null);
  const firedCuesRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      if (raw) setSavedTests(JSON.parse(raw));
    } catch { /* silent */ }
  }, []);

  // عدّاد مدة التسجيل
  useEffect(() => {
    if (phase !== "recording") return;
    setElapsed(0);
    const t = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(t);
  }, [phase, pageIdx]);

  const selectedSurahObj = surahs.find((s) => s.id === selectedSurah);
  const filteredSurahs = surahSearch.trim()
    ? surahs.filter((s) => s.name.includes(surahSearch.trim()) || s.transliteration.toLowerCase().includes(surahSearch.trim().toLowerCase()))
    : surahs;

  const currentPage = pages[pageIdx] ?? null;

  /* ---------- بدء التلاوة: تحميل السورة وتقسيمها صفحات ---------- */

  const startRecitation = async () => {
    if (selectedSurah <= 0) {
      alert("اختر سورة أولاً.");
      return;
    }
    setLoading(true);
    try {
      const data = await fetchSurah(selectedSurah);
      const from = fromVerse > 0 ? fromVerse : 1;
      const to = toVerse > 0 ? toVerse : data.verses.length;
      const verses: VerseItem[] = data.verses
        .filter((v) => v.number >= from && v.number <= to)
        .map((v) => {
          const raw = v.text.trim();
          // افصل البسملة المدمجة في الآية 1 عن السورة (ما عدا الفاتحة والنمل والتوبة)
          const split = splitBasmalaPrefix(raw, selectedSurah, v.number);
          return {
            surahId: selectedSurah,
            verseNumber: v.number,
            text: split?.rest ?? raw,
            basmala: split?.basmala,
            page: v.page,
            juz: v.juz,
          };
        })
        .filter((v) => v.text.length > 0);
      if (verses.length === 0) {
        alert("لا توجد آيات في هذا النطاق.");
        setLoading(false);
        return;
      }
      const groups: PageGroup[] = [];
      for (const v of verses) {
        const last = groups[groups.length - 1];
        if (last && last.page === v.page) last.verses.push(v);
        else groups.push({ page: v.page, juz: v.juz, verses: [v] });
      }
      setPages(groups);
      setPageIdx(0);
      setSession([]);
      setAnalysis(null);
      setRecognizedText("");
      setPhase("ready");
      savedPageRef.current = null;
      setStep("recite");
    } catch {
      alert("تعذر تحميل السورة. تحقق من الاتصال بالإنترنت.");
    }
    setLoading(false);
  };

  /* ---------- التسجيل: وضع المتصفح ---------- */

  /* ---------- المطابقة الحيّة أثناء التسجيل (تلوين + تنبيه فوري) ---------- */

  const resetLiveState = () => {
    setLiveMatch(null);
    setLivePos(null);
    firedCuesRef.current = new Set();
  };

  // تُستدعى مع كل نتيجة تعرّف: تحاذي المسموع مع الصفحة، تلوّن، وتنبّه (نغمة+اهتزاز)
  // عند أول ظهور لخطأ أو قفز — مع كبح مدمج في cue() حتى لا يتحول لضجيج.
  // محاطة بحماية كاملة: أي استثناء لا يوقف التحليل أبداً.
  const updateLiveMatch = () => {
    try {
      const page = pages[pageIdx];
      if (!page || !recordingRef.current) return;
      const heardTokens = mergeVariants(variantsRef.current);
      if (heardTokens.length < 3) return; // انتظر سياقاً كافياً قبل الحكم
      // المرجع بمستوى الكلمة (لا الآية): كل كلمة مع رقم آيتها
      const ref = page.verses.flatMap((v) =>
        v.text.split(/\s+/).filter(Boolean).map((t) => ({ text: t, verseNumber: v.verseNumber })),
      );
      // البسملة آية أولى فقط في الفاتحة — في غيرها تُتجاهل إن تصدّرت التلاوة
      const bismillahFirst = selectedSurah === 1 && page.verses[0]?.verseNumber === 1;
      const m = matchPage(ref, "", bismillahFirst, heardTokens);
      // تلوين حي لكل آية
      let cursor = 0;
      const perVerse: WordStatus[][] = page.verses.map((v) => {
        const n = v.text.split(/\s+/).filter(Boolean).length;
        const slice = m.verdicts.slice(cursor, cursor + n);
        cursor += n;
        return slice.map((d) => d.status);
      });
      setLiveMatch(perVerse);
      // وسم التتبع: آخر كلمة طوبِقت فعلاً (صحيحة أو خطأ) — يُبرَز نابضاً في العرض
      let pos = -1;
      for (let k = 0; k < m.verdicts.length; k++) {
        const st = m.verdicts[k].status;
        if (st === "correct" || st === "wrong") pos = k;
      }
      if (pos >= 0) {
        let acc = 0;
        for (let vi = 0; vi < page.verses.length; vi++) {
          const n = page.verses[vi].text.split(/\s+/).filter(Boolean).length;
          if (pos < acc + n) {
            const done = m.verdicts.filter((d) => d.status === "correct" || d.status === "wrong").length;
            setLivePos({ verseIdx: vi, wordIdx: pos - acc, ayah: page.verses[vi].verseNumber, done, total: m.verdicts.length });
            break;
          }
          acc += n;
        }
      }
    // تنبيه فوري لأول ظهور
    cursor = 0;
    page.verses.forEach((v, vi) => {
      const n = v.text.split(/\s+/).filter(Boolean).length;
      for (let wi = 0; wi < n; wi++) {
        const d = m.verdicts[cursor + wi];
        if (!d) continue;
        const key = `${vi}:${wi}`;
        if (d.status === "wrong" && !firedCuesRef.current.has(key + ":w")) {
          firedCuesRef.current.add(key + ":w");
          cue("wrong");
        } else if (d.status === "missing" && heardTokens.length >= 6) {
          // نغمة القفز مرة واحدة عند بداية كل تتابع متخطى
          const prevStatus = wi > 0 ? m.verdicts[cursor + wi - 1]?.status : cursor > 0 ? m.verdicts[cursor - 1]?.status : null;
          if (prevStatus !== "missing" && !firedCuesRef.current.has(key + ":s")) {
            firedCuesRef.current.add(key + ":s");
            cue("skip");
          }
        }
      }
      cursor += n;
    });
    } catch {
      /* أي خطأ في المطابقة الحية يُتجاهل — التحليل النهائي هو الحكم */
    }
  };

  const startWebSpeech = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      alert("المتصفح لا يدعم التعرف على الصوت. استخدم Chrome أو Edge أو Safari حديث.");
      return;
    }
    const recognition = new SR();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 5;
    recognition.lang = "ar-SA";

    variantsRef.current = [];
    evaluatedRef.current = false;
    recordingRef.current = true;
    restartCountRef.current = 0;

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      let interim = "";
      const finals: string[] = [];
      for (let r = 0; r < event.results.length; r++) {
        const result = event.results[r];
        if (result.isFinal) {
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
      updateLiveMatch();
    };

    recognition.onerror = (event: { error: string }) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        recordingRef.current = false;
        evaluatedRef.current = true;
        setPhase("ready");
        alert("تم رفض إذن الميكروفون. اسمح بالميكروفون من إعدادات المتصفح ثم أعد المحاولة.");
      }
      // أخطاء no-speech / network العابرة يتجاوزها إعادة التشغيل التلقائي عبر onend
    };

    recognition.onend = () => {
      // إعادة التشغيل التلقائي للتلاوات الطويلة — بمهلة قصيرة (إعادة فورية قد تفشل
      // على بعض نسخ كروم) وحدّ أقصى للمحاولات حتى لا يتوقف التحليل أبداً.
      if (recordingRef.current && !evaluatedRef.current) {
        restartCountRef.current += 1;
        if (restartCountRef.current <= 25) {
          setTimeout(() => {
            if (!recordingRef.current || evaluatedRef.current) return;
            try {
              recognition.start();
            } catch {
              evaluatedRef.current = true;
              finalizeBrowser();
            }
          }, 350);
          return;
        }
      }
      if (!evaluatedRef.current) {
        evaluatedRef.current = true;
        finalizeBrowser();
      }
    };

    recognitionRef.current = recognition;
    setPhase("recording");
    setRecognizedText("جاري الاستماع... اقرأ الصفحة كاملة بصوت واضح");
    try {
      recognition.start();
    } catch {
      recordingRef.current = false;
      setPhase("ready");
      alert("تعذر بدء الاستماع. أعد المحاولة.");
    }
  };

  const finalizeBrowser = () => {
    try {
      const page = pages[pageIdx];
      if (!page) {
        setPhase("ready");
        return;
      }
    const variants = variantsRef.current;
    const mergedTokens = mergeVariants(variants);
    const spokenAll = mergedTokens.join(" ");
    const bismillahFirst = selectedSurah === 1 && page.verses[0]?.verseNumber === 1;
    // المرجع بمستوى الكلمة (لا الآية): كل كلمة مع رقم آيتها
    const ref = page.verses.flatMap((v) =>
      v.text.split(/\s+/).filter(Boolean).map((t) => ({ text: t, verseNumber: v.verseNumber })),
    );
    const m = matchPage(ref, "", bismillahFirst, mergedTokens);

    let cursor = 0;
    const grades: VerseGrade[] = page.verses.map((v) => {
      const words = v.text.split(/\s+/).filter(Boolean);
      const slice = m.verdicts.slice(cursor, cursor + words.length);
      cursor += words.length;
      const status = slice.map((d) => d?.status ?? "untested");
      const okArr = status.map((s) => s === "correct");
      const isMadd = slice.map((d) => d?.isMadd ?? false);
      const counted = status.filter((s) => s !== "untested");
      const okCount = status.filter((s) => s === "correct").length;
      return {
        verse: v,
        words,
        correct: okArr,
        status,
        isMadd,
        percentage: counted.length > 0 ? Math.round((okCount / counted.length) * 100) : 0,
      };
    });
    const total = m.correct + m.wrong + m.missing;
    const spoken = variants[0] || "";
    setAnalysis({
      page: page.page,
      juz: page.juz,
      grades,
      total,
      correct: m.correct,
      wrong: m.wrong,
      missing: m.missing,
      maddErrors: m.maddErrors,
      skippedVerses: m.skippedVerses,
      percentage: total > 0 ? Math.round((m.correct / total) * 100) : 0,
      spoken,
    });
    if (!spokenAll.trim()) setRecognizedText("لم يتم سماع أي صوت — تأكد من الميكروفون وأعد التلاوة.");
    else setRecognizedText(spoken);
    // تنبيه ملخص واحد (الأهم أولاً) — التنبيهات التفصيلية صدرت حيّة أثناء التلاوة
    if (m.skippedVerses.length > 0) cue("ayah");
    else if (m.wrong > 0) cue("wrong");
    else if (m.missing > 0) cue("skip");
    setPhase("graded");
    } catch {
      // لا يتجمد التحليل أبداً: عند أي عطل نعيد الجاهزية مع رسالة واضحة
      setPhase("ready");
      setRecognizedText("");
      alert("تعذّر تحليل التلاوة. أعد المحاولة (يُفضَّل تلاوة الصفحة كاملة بصوت واضح).");
    }
  };

  /* ---------- بدء / إيقاف (وضع المتصفح المجاني فقط) ---------- */

  const startRecording = () => {
    setAnalysis(null);
    setRecognizedText("");
    resetLiveState();
    primeAudio();
    startWebSpeech();
  };

  const stopAndAnalyze = () => {
    recordingRef.current = false;
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch { /* تجاهل */ }
      // سيتكفل onend بالتحليل النهائي عبر finalizeBrowser
      // احتياط: لو لم يُستدعَ onend خلال ثانيتين حلّل مباشرة
      setTimeout(() => {
        if (!evaluatedRef.current) {
          evaluatedRef.current = true;
          finalizeBrowser();
        }
      }, 2500);
    }
    setRecognizedText("جاري تحليل التلاوة...");
  };

  /* ---------- التنقل والحفظ ---------- */

  const saveAnalysis = (a: PageAnalysis) => {
    const test: SavedTest = {
      id: `${a.page}-${Date.now()}`,
      date: Date.now(),
      surahId: selectedSurah,
      surahName: `${selectedSurahObj?.name || ""} — صفحة ${a.page}`,
      page: a.page,
      fromVerse: a.grades[0]?.verse.verseNumber ?? 0,
      toVerse: a.grades[a.grades.length - 1]?.verse.verseNumber ?? 0,
      total: a.total,
      correct: a.correct,
      percentage: a.percentage,
      details: a.grades.map((g) => ({
        surah: g.verse.surahId,
        verse: g.verse.verseNumber,
        words: g.words,
        correct: g.correct,
        missing: g.status.map((s) => s === "missing"),
        percentage: g.percentage,
      })),
    };
    setSavedTests((prev) => {
      const next = [test, ...prev].slice(0, 30);
      try { localStorage.setItem(HISTORY_KEY, JSON.stringify(next)); } catch { /* silent */ }
      return next;
    });
  };

  const persistCurrentPage = () => {
    if (analysis && savedPageRef.current !== analysis.page) {
      saveAnalysis(analysis);
      savedPageRef.current = analysis.page;
      setSession((prev) => {
        if (prev.some((p) => p.page === analysis.page)) return prev;
        return [...prev, analysis];
      });
    }
  };

  const goToPage = (idx: number) => {
    if (idx < 0 || idx >= pages.length) return;
    stopSources();
    persistCurrentPage();
    setPageIdx(idx);
    setAnalysis(null);
    setRecognizedText("");
    resetLiveState();
    setPhase("ready");
  };

  const stopSources = () => {
    recordingRef.current = false;
    evaluatedRef.current = true;
    try { recognitionRef.current?.abort(); } catch { /* تجاهل */ }
  };

  const retryPage = () => {
    stopSources();
    setAnalysis(null);
    setRecognizedText("");
    resetLiveState();
    setPhase("ready");
  };

  const finishSession = () => {
    stopSources();
    persistCurrentPage();
    setStep("result");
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

  /* ---------- العرض ---------- */

  const renderGraded = (words: string[], correct: boolean[], missing?: boolean[], isMadd?: boolean[]) => (
    <span>
      {words.map((w, i) => {
        const cls = correct[i]
          ? "text-[var(--success)]"
          : missing?.[i]
            ? "text-[var(--warning)] underline decoration-wavy decoration-[var(--warning)]"
            : "text-[var(--danger)] underline decoration-wavy decoration-[var(--danger)]";
        const title = !correct[i] ? (missing?.[i] ? "كلمة متخطاة — لم تُتلَ" : isMadd?.[i] ? "خطأ مدّ — راجع مقدار المد" : "كلمة خطأ") : undefined;
        return (
          <span key={i} className={cls} title={title}>
            {w}{i < words.length - 1 ? " " : ""}
          </span>
        );
      })}
    </span>
  );

  const scoreColor = (p: number) =>
    p >= 80 ? "text-[var(--success)]" : p >= 50 ? "text-[var(--gold-dark)]" : "text-[var(--danger)]";

  /* ===== شاشة ملخص الجلسة ===== */
  if (step === "result") {
    const totalWords = session.reduce((s, p) => s + p.total, 0);
    const correctWords = session.reduce((s, p) => s + p.correct, 0);
    const avg = totalWords > 0 ? Math.round((correctWords / totalWords) * 100) : 0;
    return (
      <div className="bg-[var(--card)] rounded-2xl border border-[var(--border)] p-6 md:p-8 text-center fade-in">
        <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 ${
          avg >= 80 ? "bg-[var(--success)]/10 text-[var(--success)]" :
          avg >= 50 ? "bg-[var(--gold-light)] text-[var(--gold-dark)]" :
          "bg-[var(--danger)]/10 text-[var(--danger)]"
        }`}>
          <svg className="w-10 h-10" fill="currentColor" viewBox="0 0 24 24">
            <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-[var(--primary-dark)] mb-2">ملخص جلسة التلاوة</h2>
        <p className="text-5xl font-bold text-[var(--primary)] mb-1">{avg}%</p>
        <p className="text-[var(--text-muted)] mb-6">{session.length} {session.length === 1 ? "صفحة" : "صفحات"} • {correctWords} كلمة صحيحة من {totalWords}</p>
        {session.length > 0 && (
          <div className="text-right space-y-2 mb-6 max-h-72 overflow-y-auto">
            {session.map((p) => (
              <div key={p.page} className="flex items-center gap-3 p-3 bg-[var(--card-hover)] rounded-lg">
                <span className="text-sm font-bold text-[var(--foreground)]">صفحة {p.page}</span>
                <div className="flex-1 h-2 rounded-full bg-[var(--card)] overflow-hidden">
                  <div className={`h-full ${p.percentage >= 80 ? "bg-[var(--success)]" : p.percentage >= 50 ? "bg-[var(--gold)]" : "bg-[var(--danger)]"}`} style={{ width: `${p.percentage}%` }} />
                </div>
                <span className={`text-sm font-bold ${scoreColor(p.percentage)}`}>{p.percentage}%</span>
              </div>
            ))}
          </div>
        )}
        <div className="flex justify-center gap-3 flex-wrap">
          <button type="button" onClick={() => { setSession([]); setStep("setup"); }} className="px-8 py-3 bg-[var(--primary)] text-white rounded-xl font-medium hover:bg-[var(--primary-light)]">تلاوة جديدة</button>
          <button type="button" onClick={() => { setSession([]); setStep("setup"); }} className="px-6 py-3 text-sm text-[var(--text-muted)] hover:text-[var(--foreground)]">عرض السجل المحفوظ</button>
        </div>
      </div>
    );
  }

  /* ===== شاشة الإعداد ===== */
  if (step === "setup") {
    return (
      <div className="space-y-4 fade-in">
        <div className="bg-[var(--card)] rounded-2xl border border-[var(--border)] p-6 md:p-8 text-center">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[var(--primary)] to-[var(--primary-dark)] text-white flex items-center justify-center mx-auto mb-4 shadow-md">
            <svg className="w-10 h-10" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 14a4 4 0 004-4V6a4 4 0 00-8 0v4a4 4 0 004 4zm5-4a5 5 0 01-10 0H5a7 7 0 0014 0h-2zM11 18.93V22h2v-3.07A8.001 8.001 0 0020 11h-2a6 6 0 01-12 0H4a8.001 8.001 0 007 7.93z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-[var(--primary-dark)] mb-2">اختبار التلاوة بالصوت — صفحة صفحة</h2>
          <p className="text-[var(--text-muted)] mb-6">اختر سورة، تُعرض عليك <b>صفحة كاملة من المصحف</b>، اتلُها كاملة — والمصحح يلوّن <b className="text-[var(--danger)]">الكلمة الخطأ أحمر</b> (وخطأ المدّ خاصة) وينبهك <b>بنغمة واهتزاز</b> فوراً، ويكشف <b className="text-[var(--warning)]">الكلمات والآيات المتخطاة</b>.</p>

          <p className="inline-flex items-center gap-1.5 text-xs text-[var(--success)] bg-[var(--success)]/10 px-3 py-1.5 rounded-full mb-4">
            <span className="w-2 h-2 rounded-full bg-[var(--success)]" />
            يعمل مباشرة في المتصفح — مجاني ولا يحتاج خادماً
          </p>

          <div className="text-right mb-4">
            <label className="text-sm text-[var(--foreground)] block mb-1">السورة:</label>
            <button
              type="button"
              onClick={() => setShowSurahPicker((v) => !v)}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-[var(--border)] bg-[var(--card)] text-sm text-[var(--foreground)] hover:bg-[var(--card-hover)]"
            >
              <span>{selectedSurah > 0 ? `${selectedSurahObj?.id}. ${selectedSurahObj?.name}` : "اختر سورة..."}</span>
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

          <label className="flex items-center justify-center gap-2 mb-6 text-sm text-[var(--foreground)] cursor-pointer">
            <input type="checkbox" checked={hideText} onChange={(e) => setHideText(e.target.checked)} className="w-4 h-4 accent-[var(--primary)]" />
            وضع التسميع (إخفاء النص أثناء التسجيل — للحفظ)
          </label>

          <button type="button" onClick={startRecitation} disabled={loading || selectedSurah <= 0} className="px-8 py-3 bg-[var(--primary)] text-white rounded-xl font-medium hover:bg-[var(--primary-light)] disabled:opacity-50">
            {loading ? "جاري تحميل الصفحات..." : "عرض الصفحة وابدأ التلاوة"}
          </button>
        </div>

        {savedTests.length > 0 && (
          <div className="bg-[var(--card)] rounded-2xl border border-[var(--border)] p-4 md:p-6">
            <h3 className="text-sm font-bold text-[var(--primary-dark)] flex items-center gap-2 mb-3">
              <svg className="w-4 h-4 text-[var(--gold-dark)]" fill="currentColor" viewBox="0 0 24 24"><path d="M13 3a9 9 0 00-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42A8.954 8.954 0 0013 21a9 9 0 000-18zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z" /></svg>
              التلاوات المحفوظة ({savedTests.length})
            </h3>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {savedTests.map((t) => (
                <div key={t.id} className="flex items-center gap-2 p-3 bg-[var(--card-hover)] rounded-lg">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[var(--foreground)] truncate">{t.surahName}</p>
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
                    <p className="quran-text text-xl leading-loose">{renderGraded(d.words, d.correct, d.missing)}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ===== شاشة التلاوة (صفحة كاملة) ===== */
  if (!currentPage) return null;

  const isGraded = phase === "graded" && analysis;
  const pageNum = currentPage.page;

  // تلوين حي أثناء التسجيل (وضع المتصفح): صحيحة خضراء، خطأ أحمر فوراً، متخطاة كهرمانية
  const liveGrades: WordStatus[][] | null =
    phase === "recording" && liveMatch ? liveMatch : null;

  return (
    <div className="bg-[var(--card)] rounded-2xl border border-[var(--border)] p-4 md:p-8 fade-in">
      {/* شريط الصفحة والتنقل */}
      <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
        <button
          type="button" onClick={() => goToPage(pageIdx + 1)} disabled={pageIdx >= pages.length - 1}
          className="px-3 py-2 rounded-lg text-sm bg-[var(--card-hover)] text-[var(--foreground)] disabled:opacity-40 hover:bg-[var(--gold-light)]"
        >
          → التالية
        </button>
        <div className="text-center">
          <p className="text-sm font-bold text-[var(--primary-dark)]">{selectedSurahObj?.name} — صفحة {pageNum}</p>
          <p className="text-[11px] text-[var(--text-muted)]">الصفحة {pageIdx + 1} من {pages.length} • الجزء {currentPage.juz}</p>
        </div>
        <button
          type="button" onClick={() => goToPage(pageIdx - 1)} disabled={pageIdx <= 0}
          className="px-3 py-2 rounded-lg text-sm bg-[var(--card-hover)] text-[var(--foreground)] disabled:opacity-40 hover:bg-[var(--gold-light)]"
        >
          السابقة ←
        </button>
      </div>

      <div className="flex items-center justify-center gap-2 mb-4">
        <label htmlFor="pageJump" className="text-xs text-[var(--text-muted)]">انتقال مباشر:</label>
        <select
          id="pageJump" value={pageIdx}
          onChange={(e) => goToPage(parseInt(e.target.value))}
          className="px-2 py-1.5 border border-[var(--border)] rounded-lg text-xs bg-[var(--card)] text-[var(--foreground)] max-w-[140px]"
        >
          {pages.map((p, i) => (<option key={p.page} value={i}>صفحة {p.page}</option>))}
        </select>
      </div>

      {/* نص الصفحة */}
      <div className="quran-text text-2xl md:text-[1.7rem] text-center mb-4 p-5 md:p-8 bg-[var(--gold-light)] rounded-xl leading-[2.6] border border-[var(--border)]">
        {phase === "recording" && hideText ? (
          <span className="block py-8">
            <span className="block text-4xl mb-3">🙈</span>
            <span className="block text-base text-[var(--text-muted)]">وضع التسميع — اتلُ من حفظك ثم اضغط «إيقاف وتحليل»</span>
          </span>
        ) : (
          currentPage.verses.map((v, vi) => {
            const words = v.text.split(/\s+/).filter(Boolean);
            let content: React.ReactNode;
            if (isGraded && analysis) {
              const g = analysis.grades[vi];
              content = g ? renderGraded(g.words, g.correct, g.status.map((s) => s === "missing"), g.isMadd) : <span>{v.text}</span>;
            } else if (liveGrades) {
              const sts = liveGrades[vi] ?? [];
              // وسم التتبع: آخر كلمة طوبِقت تُبرَز نابضة
              const tracked = phase === "recording" && livePos && livePos.verseIdx === vi ? livePos.wordIdx : -1;
              content = (
                <span>
                  {words.map((w, i) => {
                    const st = sts[i];
                    const cls =
                      st === "correct" ? "text-[var(--success)] font-bold"
                      : st === "wrong" ? "text-[var(--danger)] font-bold underline decoration-wavy decoration-[var(--danger)]"
                      : st === "missing" ? "text-[var(--warning)] font-bold"
                      : "";
                    return (
                      <span key={i} className={`${cls}${i === tracked ? " tracking-cursor" : ""}`}>
                        {w}{i < words.length - 1 ? " " : ""}
                      </span>
                    );
                  })}
                </span>
              );
            } else {
              content = <span>{v.text}</span>;
            }
            return (
              <span key={`${v.surahId}-${v.verseNumber}`}>
                {v.basmala && (
                  <span className="block text-center text-[var(--gold-dark)] border border-[var(--gold)]/40 rounded-xl px-4 py-2 my-2 mx-auto max-w-md text-[0.85em] leading-[2.2] bg-white/40">
                    {v.basmala}
                  </span>
                )}
                {content}
                <span className="ayah-number">{v.verseNumber}</span>{" "}
              </span>
            );
          })
        )}
      </div>

      {/* وسم التتبع الحي: الموضع الحالي للتلاوة */}
      {phase === "recording" && livePos && (
        <p className="text-center text-xs text-[var(--primary)] font-bold mb-3 fade-in">
          📍 آية {livePos.ayah} • {livePos.done} من {livePos.total} كلمة
        </p>
      )}

      {/* نتيجة التحليل */}
      {isGraded && analysis && (
        <div className="text-center mb-4 fade-in">
          <p className={`text-4xl font-bold ${scoreColor(analysis.percentage)}`}>{analysis.percentage}%</p>
          <p className="text-xs text-[var(--text-muted)] mb-2">
            {analysis.correct} صحيحة • {analysis.wrong} خطأ{analysis.maddErrors > 0 ? ` (مدّ: ${analysis.maddErrors})` : ""} • {analysis.missing} متخطاة • صفحة {analysis.page}
          </p>
          {analysis.skippedVerses.length > 0 && (
            <p className="text-xs font-bold text-[var(--warning)] mb-2">
              ⚠ آية متخطاة كاملة: {analysis.skippedVerses.join("، ")}
            </p>
          )}
          <div className="flex items-center justify-center gap-4 text-xs mb-3 flex-wrap">
            <span className="inline-flex items-center gap-1 text-[var(--success)]"><span className="w-3 h-3 rounded-full bg-[var(--success)]" /> صحيحة</span>
            <span className="inline-flex items-center gap-1 text-[var(--danger)]"><span className="w-3 h-3 rounded-full bg-[var(--danger)]" /> خطأ (نغمة + اهتزاز)</span>
            <span className="inline-flex items-center gap-1 text-[var(--warning)]"><span className="w-3 h-3 rounded-full bg-[var(--warning)]" /> متخطاة</span>
          </div>
          {/* تفصيل كل آية */}
          <div className="text-right space-y-1.5 max-h-56 overflow-y-auto mb-1">
            {analysis.grades.map((g, i) => (
              <div key={i} className="flex items-center gap-2 p-2 bg-[var(--card-hover)] rounded-lg">
                <span className="text-[11px] text-[var(--text-muted)] whitespace-nowrap">آية {g.verse.verseNumber}</span>
                <div className="flex-1 h-1.5 rounded-full bg-[var(--card)] overflow-hidden">
                  <div className={`h-full ${g.percentage >= 80 ? "bg-[var(--success)]" : g.percentage >= 50 ? "bg-[var(--gold)]" : "bg-[var(--danger)]"}`} style={{ width: `${g.percentage}%` }} />
                </div>
                <span className={`text-[11px] font-bold ${scoreColor(g.percentage)}`}>{g.percentage}%</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* أزرار التحكم */}
      <div className="text-center">
        {phase === "ready" && (
          <button
            type="button" onClick={startRecording}
            className="inline-flex items-center gap-2 px-8 py-4 bg-red-500 text-white rounded-2xl text-base font-bold hover:bg-red-600 transition-colors shadow-lg"
          >
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M12 14a4 4 0 004-4V6a4 4 0 00-8 0v4a4 4 0 004 4zm5-4a5 5 0 01-10 0H5a7 7 0 0014 0h-2zM11 18.93V22h2v-3.07A8.001 8.001 0 0020 11h-2a6 6 0 01-12 0H4a8.001 8.001 0 007 7.93z" /></svg>
            🎙️ ابدأ التسجيل — اتلُ الصفحة كاملة
          </button>
        )}

        {phase === "recording" && (
          <div className="flex flex-col items-center gap-3">
            <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/30 rounded-2xl px-5 py-3">
              <span className="w-3 h-3 rounded-full bg-red-500 animate-pulse" />
              <span className="text-sm font-bold text-[var(--foreground)]">جاري التسجيل {formatDuration(elapsed)}</span>
              <button
                type="button" onClick={stopAndAnalyze}
                className="px-5 py-2 bg-[var(--primary)] text-white rounded-xl text-sm font-bold hover:bg-[var(--primary-light)]"
              >
                ⏹ إيقاف وتحليل
              </button>
            </div>
            {recognizedText && (
              <p className="quran-text text-base bg-[var(--card-hover)] px-4 py-2 rounded-lg text-[var(--foreground)] max-w-full max-h-28 overflow-y-auto">
                <span className="block text-[10px] text-[var(--text-muted)] mb-1">المسموع الآن:</span>
                {recognizedText}
              </p>
            )}
            <p className="text-[11px] text-[var(--text-muted)]">اقرأ الصفحة كاملة بتأنٍ — لا تستعجل، التحليل بعد الإيقاف</p>
          </div>
        )}

        {phase === "analyzing" && (
          <div className="flex flex-col items-center gap-3 py-4">
            <svg className="animate-spin h-10 w-10 text-[var(--primary)]" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            <p className="text-sm text-[var(--text-muted)]">جاري تحليل تلاوتك للصفحة كاملة...</p>
          </div>
        )}

        {isGraded && (
          <div className="flex justify-center gap-2 flex-wrap">
            <button type="button" onClick={retryPage} className="px-4 py-2.5 text-sm rounded-xl bg-[var(--card-hover)] text-[var(--foreground)] hover:bg-[var(--gold-light)]">🔄 إعادة تلاوة الصفحة</button>
            {pageIdx < pages.length - 1 ? (
              <button type="button" onClick={() => goToPage(pageIdx + 1)} className="px-6 py-2.5 bg-[var(--primary)] text-white rounded-xl text-sm font-bold hover:bg-[var(--primary-light)]">حفظ والصفحة التالية →</button>
            ) : (
              <button type="button" onClick={finishSession} className="px-6 py-2.5 bg-[var(--primary)] text-white rounded-xl text-sm font-bold hover:bg-[var(--primary-light)]">حفظ وعرض ملخص الجلسة</button>
            )}
            <button type="button" onClick={finishSession} className="px-4 py-2.5 text-sm text-[var(--text-muted)] hover:text-[var(--foreground)]">إنهاء الجلسة</button>
          </div>
        )}

        {phase !== "graded" && phase !== "ready" && null}
      </div>

      <div className="text-center mt-4">
        <button type="button" onClick={() => { stopSources(); setStep("setup"); }} className="text-xs text-[var(--text-muted)] hover:text-[var(--foreground)] underline underline-offset-4">
          تغيير السورة / العودة للإعداد
        </button>
      </div>
    </div>
  );
}
