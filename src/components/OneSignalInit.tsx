"use client";

import { useEffect } from "react";
import { initOneSignal } from "@/lib/onesignal";

/** تهيئة OneSignal مرة واحدة عند دخول التطبيق (بلا أثر إن لم يُضبط App ID) */
export default function OneSignalInit() {
  useEffect(() => {
    initOneSignal().catch(() => { /* silent */ });
  }, []);
  return null;
}
