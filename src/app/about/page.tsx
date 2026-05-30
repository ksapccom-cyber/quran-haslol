import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "عن التطبيق - القرآن الكريم",
  description: "معلومات عن تطبيق القرآن الكريم ومصادر النصوص والتلاوات",
};

export default function AboutPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="text-center mb-8 fade-in">
        <h1 className="text-3xl font-bold text-[var(--primary-dark)]">عن التطبيق</h1>
        <p className="text-[var(--text-muted)] text-sm mt-2">
          تطبيق القرآن الكريم بنسخة مصحف المدينة النبوية
        </p>
      </div>

      <div className="space-y-5 leading-relaxed text-[var(--foreground)]">
        <section className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6">
          <h2 className="text-xl font-bold text-[var(--primary)] mb-3">نبذة</h2>
          <p>
            تطبيق القرآن الكريم يتيح تصفح المصحف والاستماع للتلاوة بمقرئين متعددين،
            مع أدوات للحفظ والتجويد والتفسير ومواقيت الصلاة والأذكار، بواجهة عربية بسيطة.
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
            هذا التطبيق وقف لله تعالى، لا يُقصد منه أي ربح، ونسأل الله أن يتقبله خالصاً لوجهه الكريم.
            وفي حال وجود أي خطأ أو ملاحظة نرجو التواصل لتصحيحه.
          </p>
        </section>

        <section className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6">
          <h2 className="text-xl font-bold text-[var(--primary)] mb-3">الوقف</h2>
          <p>
            وقف لله تعالى عن العبد الفقير محمد بن هشلول ووالديه ومن ساهم في تطويره ونشره. نسخة مصحف المدينة النبوية -
            جميع الحقوق موقوفة لله تعالى.
          </p>
        </section>
      </div>
    </div>
  );
}
