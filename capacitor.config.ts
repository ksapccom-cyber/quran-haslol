import type { CapacitorConfig } from "@capacitor/cli";

/**
 * إعداد تطبيقَي الجوال (iOS + Android) عبر Capacitor.
 *
 * `BUILD_MODE=mobile` في next.config.ts يُصدر `out/` ثابتاً، وهذا ما يُغلَّف هنا.
 * ملاحظة: `appName` بحروف لاتينية لأن اسم مشروع Xcode/Gradle لا يتحمل العربية
 * بسلامة في أدوات البناء — والاسم العربي يُضبط في CFBundleDisplayName و strings.xml.
 */
const config: CapacitorConfig = {
  appId: "com.ksapc.quranhaslol",
  appName: "QuranHaslol",
  webDir: "out",
  // لا نستخدم server.url: المحتوى مُغلَّف داخل التطبيق (أسرع، وقبول أفضل في المتاجر)
  android: {
    allowMixedContent: false,
  },
  ios: {
    contentInset: "automatic",
    scheme: "QuranHaslol",
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 0,
    },
  },
};

export default config;
