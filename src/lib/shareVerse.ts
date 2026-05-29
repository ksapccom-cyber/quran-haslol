"use client";

export interface VerseImageOptions {
  text: string;
  surahName: string;
  verseNumber: number;
  bgFrom?: string;
  bgTo?: string;
  textColor?: string;
  goldColor?: string;
}

export function generateVerseImage(opts: VerseImageOptions): string {
  const {
    text,
    surahName,
    verseNumber,
    bgFrom = "#1b4332",
    bgTo = "#2d6a4f",
    textColor = "#ffffff",
    goldColor = "#c9a96e",
  } = opts;

  const W = 1080;
  const H = 1080;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, bgFrom);
  grad.addColorStop(1, bgTo);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = goldColor;
  ctx.lineWidth = 4;
  ctx.strokeRect(40, 40, W - 80, H - 80);
  ctx.lineWidth = 2;
  ctx.strokeRect(60, 60, W - 120, H - 120);

  ctx.fillStyle = goldColor;
  ctx.font = "bold 40px 'Amiri','Traditional Arabic',serif";
  ctx.textAlign = "center";
  ctx.fillText(`﴿ ${surahName} ﴾`, W / 2, 160);
  ctx.font = "28px 'Amiri','Traditional Arabic',serif";
  ctx.fillText(`الآية ${verseNumber}`, W / 2, 210);

  ctx.fillStyle = textColor;
  ctx.font = "bold 56px 'Amiri','Traditional Arabic',serif";
  ctx.direction = "rtl";
  ctx.textAlign = "center";

  const maxWidth = W - 180;
  const lineHeight = 90;
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth) {
      if (line) lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);

  const totalHeight = lines.length * lineHeight;
  let startY = (H - totalHeight) / 2 + 30;
  for (const l of lines) {
    ctx.fillText(l, W / 2, startY);
    startY += lineHeight;
  }

  ctx.fillStyle = goldColor;
  ctx.font = "24px 'Amiri','Traditional Arabic',serif";
  ctx.fillText("quran-haslol.vercel.app", W / 2, H - 90);

  return canvas.toDataURL("image/png");
}

export async function shareVerse(opts: VerseImageOptions): Promise<boolean> {
  const dataUrl = generateVerseImage(opts);
  if (!dataUrl) return false;

  const blob = await (await fetch(dataUrl)).blob();
  const file = new File([blob], `verse-${opts.surahName}-${opts.verseNumber}.png`, { type: "image/png" });

  const nav = navigator as Navigator & { canShare?: (data: ShareData) => boolean; share?: (data: ShareData) => Promise<void> };
  if (nav.canShare && nav.share && nav.canShare({ files: [file] })) {
    try {
      await nav.share({
        title: `سورة ${opts.surahName} - آية ${opts.verseNumber}`,
        text: opts.text,
        files: [file],
      });
      return true;
    } catch {
      return false;
    }
  }

  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = `verse-${opts.surahName}-${opts.verseNumber}.png`;
  a.click();
  return true;
}
