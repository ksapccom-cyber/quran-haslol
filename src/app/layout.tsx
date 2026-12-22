import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Amiri, Scheherazade_New } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import { ThemeProvider } from "@/lib/theme";
import { ReadingFontProvider } from "@/lib/fontScale";
import { SplashScreenWrapper } from "@/components/SplashScreen";
import AdhanAuto from "@/components/AdhanAuto";
import OneSignalInit from "@/components/OneSignalInit";
import VisitorCounter from "@/components/VisitorCounter";
import PWAInstaller from "@/components/PWAInstaller";

const amiri = Amiri({
  subsets: ["arabic"],
  weight: ["400", "700"],
  variable: "--font-amiri",
  display: "swap",
});

const scheherazade = Scheherazade_New({
  subsets: ["arabic"],
  weight: ["400", "700"],
  variable: "--font-scheherazade",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://quran-haslol.vercel.app"),
  title: "القرآن الكريم - مصحف المدينة النبوية",
  description: "تطبيق القرآن الكريم بنسخة مصحف المدينة المنورة، تصفح، استماع بمقرئين متعددين، واختبارات الحفظ والتجويد والتلاوة",
  applicationName: "القرآن الكريم",
  authors: [{ name: "محمد بن هشلول" }],
  keywords: ["القرآن", "مصحف المدينة", "تلاوة", "تجويد", "حفظ", "اختبارات"],
  icons: {
    icon: "/icon-512.png",
    apple: "/icon-192.png",
  },
  openGraph: {
    title: "القرآن الكريم - مصحف المدينة النبوية",
    description: "تصفح و استماع و اختبارات الحفظ والتجويد",
    type: "website",
    locale: "ar_SA",
    images: [{ url: "/quran123.png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#1b4332",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" className={`${amiri.variable} ${scheherazade.variable}`} suppressHydrationWarning>
      <head>
        <link rel="manifest" href="/manifest.json" />
        <link rel="icon" href="/icon-512.png" type="image/png" />
        <link rel="apple-touch-icon" href="/icon-192.png" />
        <meta name="theme-color" content="#1b4332" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="format-detection" content="telephone=no" />
        <script dangerouslySetInnerHTML={{
          __html: `(function(){try{var t=localStorage.getItem("theme");if(t==="dark"||(t==="light"?false:window.matchMedia("(prefers-color-scheme:dark)").matches))document.documentElement.classList.add("dark")}catch(e){}})()`
        }} />
      </head>
      <body className="min-h-screen flex flex-col">
        <ThemeProvider>
          <ReadingFontProvider>
          <SplashScreenWrapper />
          <AdhanAuto />
          <OneSignalInit />
          <PWAInstaller />
          <Navbar />
          <main className="flex-1">{children}</main>
          <footer className="text-center py-6 text-xs text-[var(--text-muted)] border-t border-[var(--border)] no-print pb-safe">
            <p>وقف لله تعالى عن العبد الفقير محمد بن هشلول ووالديه ومن ساهم في تطويره ونشره</p>
            <p className="mt-1">نسخة مصحف المدينة النبوية - جميع الحقوق موقوفة لله تعالى</p>
            <p className="mt-2 flex items-center justify-center gap-3">
              <Link href="/about" className="text-[var(--primary)] font-medium hover:underline">
                عن التطبيق
              </Link>
              <span aria-hidden="true">·</span>
              <Link href="/privacy" className="text-[var(--primary)] font-medium hover:underline">
                سياسة الخصوصية
              </Link>
            </p>
            <p className="mt-2 font-medium text-[var(--foreground)]">
              برمجة: حاتم المنصور — جوال:{" "}
              <a href="tel:+966549900334" dir="ltr" className="text-[var(--primary)] font-bold hover:underline">
                0549900334
              </a>
            </p>
            <VisitorCounter />
          </footer>
          </ReadingFontProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
