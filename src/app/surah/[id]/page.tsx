import Client from "./Client";

/**
 * صفحة الخادم الرفيعة للسورة: 114 سورة تُولَّد مسبقاً للتصدير الثابت (بناء الجوال).
 */
export function generateStaticParams() {
  return Array.from({ length: 114 }, (_, i) => ({ id: String(i + 1) }));
}

export default function SurahPage() {
  return <Client />;
}
