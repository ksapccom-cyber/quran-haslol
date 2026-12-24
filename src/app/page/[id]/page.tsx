import Client from "./Client";

/**
 * صفحة الخادم الرفيعة لصفحة المصحف: 604 صفحة تُولَّد مسبقاً للتصدير الثابت.
 */
export function generateStaticParams() {
  return Array.from({ length: 604 }, (_, i) => ({ id: String(i + 1) }));
}

export default function MushafPage() {
  return <Client />;
}
