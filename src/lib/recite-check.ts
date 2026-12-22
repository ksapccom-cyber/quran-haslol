// محرك تصحيح التلاوة (وضع المتصفح — مجاني، بلا خوادم).
// مستفاد من منهجية تطبيق «إتقان» المعايرة:
//  - مطابقة صارمة للكلمات (لا تمرير للإبدالات الحقيقية كما كان يفعل Levenshtein المتساهل)
//  - محاذاة عالمية Needleman-Wunsch: تمييز الخطأ (إبدال) عن المتخطى (حذف) عن الزائد
//  - كشف القفز: تتابع كلمات ناقصة، وآية كاملة متخطاة
//  - تصنيف خطأ المدّ: كلمات تختلف بحروف المدّ فقط (ا و ي ٰ)
// ملاحظة أمانة: تفريغ المتصفح بلا تشكيل أصلاً، فكشف التشكيل مستحيل بهذه الطريقة
// (يحتاج تحليل صوتياً لا نصياً) — لذلك لا ندّعيه هنا.

export type WordStatus = "correct" | "wrong" | "missing" | "untested";

export interface PageVerdict {
  refIdx: number;
  status: WordStatus;
  heard?: string;
  isMadd?: boolean;
}

export interface SkipRun {
  start: number;
  length: number;
  verseNumbers: number[];
  fullVerses: number[];
}

export interface MatchResult {
  verdicts: PageVerdict[];
  correct: number;
  wrong: number;
  missing: number;
  maddErrors: number;
  skipRuns: SkipRun[];
  skippedVerses: number[];
}

/* ---------- التطبيع (طيّ الرسم العثماني كما تُسمع الكلمة) ---------- */

export function normalizeArabic(input: string): string {
  if (!input) return "";
  let s = input.normalize("NFC");
  // الألف الخنجرية مدّ بألف (مَٰلِك→مالك)، والواو قبلها تندمج (صَلَوٰة→صلاة)
  s = s.replace(/وٰ/g, "ا").replace(/ٰ/g, "ا");
  s = s
    .replace(/ـ/g, "")
    .replace(/[ً-ٰٟ]/g, "")
    .replace(/[ۖ-ۭ]/g, "")
    .replace(/[ؐ-ؚ]/g, "")
    .replace(/[࣓-ࣿ]/g, "")
    .replace(/[٠-٩۰-۹0-9]/g, "")
    .replace(/[​-‏؜﻿]/g, "");
  s = s.replace(/[آأإٱٲٳ]/g, "ا");
  s = s.replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/ء/g, "");
  s = s.replace(/ى/g, "ي");
  s = s.replace(/ة/g, "ه");
  s = s.replace(/\s+/g, " ").trim();
  s = s.replace(/[^ء-ي ]/g, "").replace(/\s+/g, " ").trim();
  return s;
}

export function tokenizeNormalized(input: string): string[] {
  const n = normalizeArabic(input);
  return n ? n.split(" ").filter(Boolean) : [];
}

/* ---------- معيار تطابق الكلمتين (صارم ومعاير) ---------- */

const ALLAH = "الله"; // بعد التطبيع: الة→اله؟ لا — normalizeArabic تحوّل ة→ه: "الله" تبقى "الله"

// أزواج ملتبسة تتطلب تطابقاً تاماً (خطأ حفظ حقيقي لا ضوضاء تعرّف)
const CONFUSABLES: Set<string>[] = [
  new Set(["الذين", "الدين"].map(normalizeArabic)),
  new Set(["العالمين", "الضالين"].map(normalizeArabic)),
  new Set(["اياك", "واياك"].map(normalizeArabic)),
  // فرق المدّ في كلمات متمايزة (حفص): مالك≠ملك — تطابق تام فقط
  new Set(["مالك", "ملك"].map(normalizeArabic)),
];

function sameConfusableGroup(a: string, b: string): boolean {
  return CONFUSABLES.some((g) => g.has(a) && g.has(b));
}

const LEADIN = new Set(["أعوذ", "بالله", "من", "الشيطان", "الشيطٰن", "الرجيم"].map(normalizeArabic));
const BASMALA = new Set(["بسم", "الله", "الرحمن", "الرحيم"].map(normalizeArabic));

// تسرّب حدود التعرّف: إحداهما بادئة الأخرى بفارق طول ≤٢ (ضمّ/قصّ عند حدود الكلمات)
function boundaryBleed(a: string, b: string): boolean {
  const lo = a.length <= b.length ? a : b;
  const hi = a.length <= b.length ? b : a;
  return hi.length - lo.length <= 2 && hi.startsWith(lo);
}

export function wordMatches(a: string, b: string, rasmAlef = false): boolean {
  if (!a || !b) return false;
  if (a === b) return true;
  if (b === ALLAH || a === ALLAH) return false;
  if (sameConfusableGroup(a, b)) return false;
  if (boundaryBleed(a, b)) return true; // تسرّب حدود ASR (ليس خطأ تلاوة)
  // تساهل ألف الرسم فقط: الألف الخنجريّة في الرسم العثمانيّ (الرَّحْمٰن، ذٰلك) —
  // تُقبل فقط إذا كان المرجع يحملها فعلاً (rasmAlef). أما فرق الألف العادية
  // (زلزالها↔زلزلها، جاء↔جا) فخطأ مدّ حقيقي يُكشَف ويُصنَّف عبر isMaddError.
  if (rasmAlef) {
    const fa = a.replace(/ا/g, "");
    const fb = b.replace(/ا/g, "");
    // تساهل ألف **واحدة** فقط. فرق ألفين فأكثر = كلمة مختلفة فيبقى خطأً.
    if (fa.length >= 2 && fa === fb && Math.abs(a.length - fa.length - (b.length - fb.length)) <= 1) return true;
  }
  // بادئة وصل (و/ف/يا) يضيفها المودل عند الحدود
  {
    const sl = (s: string) =>
      s.startsWith("يا") && s.length >= 4 ? s.slice(2) : s[0] === "و" || s[0] === "ف" ? (s.length >= 3 ? s.slice(1) : s) : s;
    const sa = sl(a);
    const sb = sl(b);
    if ((sa !== a || sb !== b) && (sa === sb || sa === b || a === sb) && Math.min(sa.length, sb.length) >= 2) return true;
  }
  // تكرار الحرف الأول (قالوا↔ققالوا)
  if (b.length === a.length + 1 && b[0] === b[1] && b.slice(1) === a) return true;
  if (a.length === b.length + 1 && a[0] === a[1] && a.slice(1) === b) return true;
  return false;
}

/* ---------- المحاذاة العالمية Needleman-Wunsch ---------- */
// عمليات: 0=محاذاة (sub/match)، 1=حذف مرجع (كلمة ناقصة)، 2=زيادة سماع (كلمة زائدة).
// تكلفة المحاذاة = 0 إن تطابقتا وإلا 1؛ الفجوة = 1. الكلمة المقروءة خطأً «بديل»
// لا (ناقص+زائد)، والمحذوفة فعلاً «ناقصة».

const GAP = 1;
const MAX_HYP = 2200; // سقف أمان لطول التلاوة الواحدة
// انحياز ضئيل لكسر التعادل لصالح مطابقة الكلمات المرجعية الأبكر (ترتيب التلاوة
// الطبيعي): حذف الكلمة الأبكر أغلى قليلاً. أصغر من أن يقلب أي فارق صحيح (1).
const EPS = 1e-9;

export interface Op {
  type: "sub" | "del" | "ins";
  i?: number;
  j?: number;
  matched?: boolean;
}

function align(ref: string[], hyp: string[], rasm: boolean[]): Op[] {
  const m = ref.length;
  const n = hyp.length;
  let prev = new Float64Array(n + 1);
  let cur = new Float64Array(n + 1);
  const bt = Array.from({ length: m + 1 }, () => new Uint8Array(n + 1));
  for (let j = 1; j <= n; j++) {
    prev[j] = j * GAP;
    bt[0][j] = 2;
  }
  for (let i = 1; i <= m; i++) {
    cur[0] = i * GAP;
    bt[i][0] = 1;
    const delBias = (m - (i - 1)) * EPS; // حذف الأبكر أغلى قليلاً (كسر تعادل)
    for (let j = 1; j <= n; j++) {
      const matched = wordMatches(ref[i - 1], hyp[j - 1], rasm[i - 1]);
      const sub = prev[j - 1] + (matched ? 0 : 1);
      const del = prev[j] + GAP + delBias;
      const ins = cur[j - 1] + GAP;
      let best = sub;
      let op = 0;
      if (del < best) {
        best = del;
        op = 1;
      }
      if (ins < best) {
        best = ins;
        op = 2;
      }
      cur[j] = best;
      bt[i][j] = op;
    }
    const t = prev;
    prev = cur;
    cur = t;
  }
  const ops: Op[] = [];
  let i = m;
  let j = n;
  while (i > 0 || j > 0) {
    const op = i > 0 && j > 0 ? bt[i][j] : i > 0 ? 1 : 2;
    if (op === 0) {
      ops.push({ type: "sub", i: i - 1, j: j - 1, matched: wordMatches(ref[i - 1], hyp[j - 1], rasm[i - 1]) });
      i--;
      j--;
    } else if (op === 1) {
      ops.push({ type: "del", i: i - 1 });
      i--;
    } else {
      ops.push({ type: "ins", j: j - 1 });
      j--;
    }
  }
  ops.reverse();
  return ops;
}

function stripLeadIn(hyp: string[], ref: string[], bismillahFirst: boolean): string[] {
  const leadInSet = new Set([...LEADIN, ...(bismillahFirst ? [] : BASMALA)]);
  let k = 0;
  while (k < hyp.length && leadInSet.has(hyp[k]) && !(ref.length && wordMatches(hyp[k], ref[0]))) k++;
  return hyp.slice(k);
}

// يطوي الكتل المتكررة المتتالية في المسموع: المتصفح يعيد إرسال ما سمعه عبر
// إعادة التشغيل التلقائي (نفس الجملة 2-3 مرات)، والقارئ قد يعيد الكلمة تلعثماً —
// وبدون الطيّ تُحاذى النسخ الزائدة كأخطاء متتالية كارثية. تُطوى أطول كتلة أولاً.
// (أثر جانبي نادر مقبول: «هيهات هيهات» ونحوها تُطوى لنسخة واحدة)
function collapseRepeats(tokens: string[]): string[] {
  const out = tokens.slice();
  let i = 0;
  while (i < out.length) {
    let best = 0;
    const maxL = Math.min(12, Math.floor((out.length - i) / 2));
    for (let L = 1; L <= maxL; L++) {
      let same = true;
      for (let k = 0; k < L; k++) {
        if (out[i + k] !== out[i + L + k]) {
          same = false;
          break;
        }
      }
      if (same) best = L;
    }
    if (best > 0) out.splice(i, best);
    else i++;
  }
  return out;
}

/* ---------- تصنيف خطأ المدّ: فرق حروف المدّ فقط ---------- */

const MADD_LETTERS = /[اويٰا]/g;

export function isMaddError(refWord: string, heardWord: string): boolean {
  if (!refWord || !heardWord || refWord === heardWord) return false;
  const r = refWord.replace(MADD_LETTERS, "");
  const h = heardWord.replace(MADD_LETTERS, "");
  return r.length > 0 && r === h;
}

/* ---------- فصل البسملة المدمجة في الآية الأولى ---------- */
// الـ API يدمج البسملة في نص الآية 1 (البقرة: «بِسْمِ... الٓمٓ») — نفصلها لعرضها
// كسطر زخرفي مستقل خارج التصحيح (تلاها القارئ أم تخطاها فلا أثر على النتيجة).
// الاستثناءات: الفاتحة (بسملتها آية مستقلة رقم 1) · التوبة (لا بسملة) ·
// النمل:30 (البسملة وسط الآية «وإنه بسم الله...» — آية حقيقية تُبقى وتُصحَّح).

const BASMALA_NORM = ["بسم", "الله", "الرحمن", "الرحيم"];

export function splitBasmalaPrefix(
  text: string,
  surahId: number,
  verseNumber: number,
): { basmala: string; rest: string } | null {
  if (surahId === 1 || surahId === 9 || verseNumber !== 1) return null;
  const rawWords = text.split(/\s+/).filter(Boolean);
  if (rawWords.length <= 4) return null;
  const norm = rawWords.slice(0, 4).map(normalizeArabic);
  // مقارنة متساهلة مع ألف الرسم (الرحمٰن↔الرحمن) كما في wordMatches
  const same = norm.every((w, i) => w.replace(/ا/g, "") === BASMALA_NORM[i].replace(/ا/g, ""));
  if (!same) return null;
  return { basmala: rawWords.slice(0, 4).join(" "), rest: rawWords.slice(4).join(" ") };
}

// يدمج نصوص التفريغ المتراكبة: نتائج المتصفح تراكمية (كل نتيجة امتدادٌ لسابقتها:
// «اذا» ثم «اذا زلزلت» ثم «اذا زلزلت الارض»)، ولصقها خاماً يكرر الكلمات فيتقدّم
// الوسم آياتٍ عن موضع التلاوة الحقيقي. الدمج التراكبي يلحق الجديد فقط.
export function mergeVariants(variants: string[]): string[] {
  let merged: string[] = [];
  for (const v of variants) {
    const toks = tokenizeNormalized(v);
    if (!toks.length) continue;
    if (!merged.length) {
      merged = toks.slice();
      continue;
    }
    const kMax = Math.min(merged.length, toks.length, 24);
    let k = 0;
    for (let kk = kMax; kk >= 1; kk--) {
      let ok = true;
      for (let t = 0; t < kk; t++) {
        if (merged[merged.length - kk + t] !== toks[t]) {
          ok = false;
          break;
        }
      }
      if (ok) {
        k = kk;
        break;
      }
    }
    merged = merged.concat(toks.slice(k));
  }
  return merged;
}

/* ---------- المطابقة الكاملة للصفحة ---------- */

export function matchPage(
  refWords: { text: string; verseNumber: number }[],
  heardText: string,
  bismillahFirst = false,
  preTokenized: string[] | null = null,
): MatchResult {
  // تسطيح المدخلات لمستوى الكلمة دائماً (قد تصل آية كاملة كنص واحد)
  const flat = refWords.flatMap((w) =>
    w.text
      .split(/\s+/)
      .filter(Boolean)
      .map((t) => ({ text: t, verseNumber: w.verseNumber })),
  );
  const ref = flat.map((w) => normalizeArabic(w.text));
  // ألف الرسم الخنجرية (ٰ) في الكلمة المرجعية الخام — تسامحها وحدها مقبول
  const rasm = flat.map((w) => /ٰ/.test(w.text));
  let hyp = preTokenized ?? tokenizeNormalized(heardText);
  hyp = stripLeadIn(hyp, ref, bismillahFirst);
  hyp = collapseRepeats(hyp);
  if (hyp.length > MAX_HYP) hyp = hyp.slice(0, MAX_HYP);

  const verdicts: PageVerdict[] = flat.map((_, idx) => ({ refIdx: idx, status: "missing" as WordStatus }));
  const heardOf: (string | undefined)[] = new Array(ref.length).fill(undefined);

  if (ref.length && hyp.length) {
    // تمريرة إسقاط إعادة القراءة المتأخرة: ذيل أخطاءٍ (بعد تجاوز الحذوفات الذيلية)
    // يطابق كلماتٍ قُرئت فعلاً (القارئ أعاد آيةً سابقة للمراجعة) ⇒ تُسقَط رموزه
    // ويُعاد التحليل، حتى تمريرتين.
    for (let iter = 0; iter < 3; iter++) {
      const ops = align(ref, hyp, rasm);
      let k = ops.length - 1;
      while (k >= 0 && (ops[k].type === "del" || ops[k].type === "ins")) k--;
      const tailWrong: number[] = [];
      while (k >= 0 && ops[k].type === "sub" && !ops[k].matched && ops[k].j !== undefined) {
        tailWrong.unshift(ops[k].j as number);
        k--;
      }
      if (tailWrong.length === 0) break;
      const consumed: number[] = [];
      for (const op of ops) {
        if (op.type === "sub" && op.matched && op.i !== undefined) consumed.push(op.i);
      }
      const allReread = tailWrong.every((hj) => consumed.some((ri) => wordMatches(ref[ri], hyp[hj])));
      if (!allReread) break;
      const drop = new Set(tailWrong);
      hyp = hyp.filter((_, idx) => !drop.has(idx));
      if (!hyp.length) break;
    }
    for (const op of align(ref, hyp, rasm)) {
      if (op.type === "sub" && op.i !== undefined && op.j !== undefined) {
        verdicts[op.i].status = op.matched ? "correct" : "wrong";
        heardOf[op.i] = hyp[op.j];
      }
      // del ⇒ تبقى missing | ins ⇒ كلمة زائدة من القارئ (نتجاهلها في التلوين)
    }
    // ما بعد آخر كلمة تُلِيت وما قبل أول كلمة: لم تُحاوَل أصلاً ⇒ untested (لا تُحسب)
    let lastRead = -1;
    for (let k = 0; k < verdicts.length; k++) {
      if (verdicts[k].status === "correct" || verdicts[k].status === "wrong") lastRead = k;
    }
    let firstRead = -1;
    for (let k = 0; k < verdicts.length; k++) {
      if (verdicts[k].status === "correct" || verdicts[k].status === "wrong") {
        firstRead = k;
        break;
      }
    }
    if (lastRead >= 0) {
      for (let k = lastRead + 1; k < verdicts.length; k++) {
        if (verdicts[k].status === "missing") verdicts[k].status = "untested";
      }
    }
    if (firstRead > 0) {
      for (let k = 0; k < firstRead; k++) {
        if (verdicts[k].status === "missing") verdicts[k].status = "untested";
      }
    }
  } else if (!hyp.length) {
    // لا صوت مسموع إطلاقاً: كل المرجع untested (لا اتهام بلا دليل)
    for (const v of verdicts) v.status = "untested";
  }

  // تصنيف المدّ للأخطاء + إرفاق المسموع
  let maddErrors = 0;
  verdicts.forEach((v, k) => {
    if (v.status === "wrong") {
      const hw = heardOf[k];
      if (hw) v.heard = hw;
      if (hw && isMaddError(ref[k], hw)) {
        v.isMadd = true;
        maddErrors++;
      }
    }
  });

  // كشف القفز: تتابع كلمات ناقصة (≥2) + آية كاملة متخطاة
  const skipRuns: SkipRun[] = [];
  {
    let s = -1;
    const flush = (e: number) => {
      if (s < 0) return;
      const len = e - s + 1;
      if (len >= 2) {
        const verses: number[] = [];
        for (let k = s; k <= e; k++) {
          const vn = flat[k].verseNumber;
          if (!verses.includes(vn)) verses.push(vn);
        }
        skipRuns.push({ start: s, length: len, verseNumbers: verses, fullVerses: [] });
      }
      s = -1;
    };
    for (let k = 0; k < verdicts.length; k++) {
      if (verdicts[k].status === "missing") {
        if (s < 0) s = k;
      } else flush(k - 1);
    }
    flush(verdicts.length - 1);
  }

  // آية كاملة متخطاة: كل كلماتها missing (وداخل نطاق المقروء)
  const skippedVerses: number[] = [];
  {
    const byVerse = new Map<number, number[]>();
    verdicts.forEach((v, k) => {
      if (v.status === "untested") return;
      const vn = flat[k].verseNumber;
      if (!byVerse.has(vn)) byVerse.set(vn, []);
      byVerse.get(vn)!.push(k);
    });
    for (const [vn, idxs] of byVerse) {
      if (idxs.length > 0 && idxs.every((k) => verdicts[k].status === "missing")) {
        skippedVerses.push(vn);
      }
    }
  }
  for (const run of skipRuns) {
    run.fullVerses = skippedVerses.filter((vn) => run.verseNumbers.includes(vn));
  }

  let correct = 0;
  let wrong = 0;
  let missing = 0;
  for (const v of verdicts) {
    if (v.status === "correct") correct++;
    else if (v.status === "wrong") wrong++;
    else if (v.status === "missing") missing++;
  }

  return { verdicts, correct, wrong, missing, maddErrors, skipRuns, skippedVerses };
}
