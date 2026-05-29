import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "سياسة الخصوصية - القرآن الكريم",
  description: "سياسة الخصوصية وإخلاء المسؤولية لتطبيق القرآن الكريم",
};

export default function PrivacyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="text-center mb-8 fade-in">
        <h1 className="text-3xl font-bold text-[var(--primary-dark)]">سياسة الخصوصية</h1>
        <p className="text-[var(--text-muted)] text-sm mt-2">
          Privacy Policy
        </p>
      </div>

      <div className="space-y-5 leading-relaxed text-[var(--foreground)]">
        <section className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6">
          <h2 className="text-xl font-bold text-[var(--primary)] mb-3">البيانات والخصوصية</h2>
          <p>
            هذا التطبيق لا يجمع بيانات شخصية تعريفية عن المستخدمين. تُحفظ بياناتك
            (مثل علامات القراءة وتقدم الحفظ والإعدادات) محلياً على جهازك فقط، ولا تُرسل إلى أي خادم.
          </p>
        </section>

        <section className="bg-[var(--gold-light)] border border-[var(--gold)] rounded-2xl p-6">
          <h2 className="text-xl font-bold text-[var(--gold-dark)] mb-3">إخلاء مسؤولية والمصادر</h2>
          <p className="mb-3">
            نصوص القرآن الكريم والتلاوات المستخدمة في هذا التطبيق مأخوذة من مصادر موثوقة،
            وهي: المصحف الإلكتروني لجامعة الملك سعود، ومجمع الملك فهد لطباعة المصحف الشريف.
            وجميع الحقوق في هذه النصوص والتلاوات تعود لأصحابها.
          </p>
          <p>
            هذا التطبيق وقف لله تعالى، لا يُقصد منه أي ربح. ونسأل الله أن يتقبله خالصاً لوجهه الكريم.
          </p>
        </section>

        <section className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6">
          <h2 className="text-xl font-bold text-[var(--primary)] mb-3">خدمات خارجية</h2>
          <p>
            قد يستخدم التطبيق مصادر صوتية وخدمات خارجية لعرض التلاوات ومواقيت الصلاة،
            وتخضع تلك الخدمات لسياسات الخصوصية الخاصة بمزوّديها.
          </p>
        </section>
      </div>
    </div>
  );
}
