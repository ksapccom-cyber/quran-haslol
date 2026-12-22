// التنبيه الحسّي أثناء التلاوة: نغمة مركبة (WebAudio بلا ملفات) + اهتزاز.
// مستفاد من تطبيق «إتقان»: التلاوة لا تتوقف أبداً — يُنبَّه القارئ ويُلوَّن الموضع ويمضي.
// عائلتان: خطأ (كلمة/مدّ) — نغمة هابطة + نبضة واحدة | قفز (كلمات/آية) — أوضح + متقطع.
// ملاحظة: iOS Safari لا يدعم navigator.vibrate إطلاقاً — يعمل على أندرويد فقط، والنغمة تعمل دائماً.

export type CueName = "wrong" | "skip" | "ayah";

let actx: AudioContext | null = null;

export function primeAudio() {
  try {
    if (!actx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      actx = new AC();
    }
    if (actx.state === "suspended") void actx.resume();
  } catch {
    actx = null;
  }
}

function tone(f0: number, f1: number, t0: number, dur: number, peak: number) {
  if (!actx) return;
  try {
    const t = actx.currentTime + t0;
    const osc = actx.createOscillator();
    const g = actx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(actx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch {
    /* تجاهل */
  }
}

function buzz(pattern: number | number[]) {
  try {
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch {
    /* iOS: غير مدعوم — تُسمَع النغمة فقط */
  }
}

// كبح التكرار: لا نفس النغمة أكثر من مرة كل MIN_GAP، ولا أكثر من ٤ تنبيهات/ثانية
const MIN_GAP: Record<CueName, number> = { wrong: 620, skip: 700, ayah: 1400 };
const last: Partial<Record<CueName, number>> = {};
let recent: number[] = [];

const CUES: Record<CueName, { tones: [number, number, number, number, number][]; vib: number[] }> = {
  wrong: { tones: [[420, 300, 0, 0.09, 0.16], [330, 240, 0.1, 0.11, 0.14]], vib: [55] },
  skip: { tones: [[560, 620, 0, 0.08, 0.1]], vib: [18] },
  ayah: { tones: [[520, 640, 0, 0.09, 0.11], [640, 700, 0.1, 0.08, 0.09]], vib: [22, 40, 22] },
};

export function cue(name: CueName) {
  const c = CUES[name];
  if (!c) return;
  const now = performance.now();
  if (now - (last[name] ?? -1e9) < (MIN_GAP[name] ?? 600)) return;
  recent = recent.filter((t) => now - t < 1000);
  if (recent.length >= 4) return;
  last[name] = now;
  recent.push(now);
  primeAudio();
  for (const t of c.tones) tone(t[0], t[1], t[2], t[3], t[4]);
  buzz(c.vib);
}
