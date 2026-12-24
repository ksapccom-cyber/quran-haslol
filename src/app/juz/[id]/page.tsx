import Client from "./Client";

/**
 * صفحة الخادم الرفيعة للجزء: مطلوبة لـ `output: export` في بناء الجوال
 * (التصدير الثابت يتطلب معرفة كل المسارات مسبقاً). المكوّن الفعلي في Client.tsx
 * ويقرأ المعرّف بنفسه عبر useParams.
 */
export function generateStaticParams() {
  return Array.from({ length: 30 }, (_, i) => ({ id: String(i + 1) }));
}

export default function JuzPage() {
  return <Client />;
}
