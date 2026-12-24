/**
 * بناء التصدير الثابت لتطبيق الجوال (Capacitor).
 *
 * لماذا هذا السكربت؟ `output: 'export'` في Next.js يرفض مسارات API (route handlers)،
 * لكننا نحتاج تلك المسارات في نشر الويب على Vercel. فالحل: نُخفي مجلد المسارات
 * أثناء بناء الجوال فقط، ثم نعيده كما كان — فيبقى نشر الويب سليماً بلا تغيير.
 *
 * التطبيق الأصلي لا يحتاج المسارات محلياً: يناديها على
 * https://quran-haslol.vercel.app/api/... لأن مفتاح OneSignal السري يقيم على الخادم.
 *
 * الاستخدام: npm run build:mobile
 */
import { renameSync, existsSync, rmSync } from "node:fs";
import { execSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const apiDir = join(root, "src", "app", "api");
// الاختزان خارج src/app تماماً — أي مجلد داخل app router قد يُفسد البناء
const stashDir = join(root, ".api-stash-mobile");

function restore() {
  if (existsSync(stashDir) && !existsSync(apiDir)) {
    renameSync(stashDir, apiDir);
  } else if (existsSync(stashDir)) {
    rmSync(stashDir, { recursive: true, force: true });
  }
}

if (!existsSync(apiDir)) {
  console.error("لا يوجد مجلد src/app/api — لا داعي للبناء الخاص.");
  process.exit(1);
}

renameSync(apiDir, stashDir);
console.log("▸ أُخفي مجلد مسارات API مؤقتاً لبناء التصدير الثابت");

try {
  // تنظيف ضروري: ملفات الأنواع المُولَّدة في .next/dev/types تحفظ مراجع مسارات API
  // المُخفاة فتفشل فحوص TypeScript. بناء نظيف يحلّها.
  const nextDir = join(root, ".next");
  if (existsSync(nextDir)) rmSync(nextDir, { recursive: true, force: true });

  execSync("npx next build", {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, BUILD_MODE: "mobile" },
  });
  console.log("▸ تم بناء out/ بنجاح — جاهز للتغليف في Capacitor");
} finally {
  restore();
  console.log("▸ أُعيد مجلد مسارات API كما كان");
}
