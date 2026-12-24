import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 30;

/**
 * معرّف قناة الإشعار لأندرويد (يُنشأ في لوحة OneSignal: Settings ← Push & in-app setup
 * ← Android Notification Channels) وتُضبط فيها الأهمية Urgent/High والصوت المخصص
 * `adhan_full` (بلا امتداد الملف). القناة هي ما يجعل الأذان الكامل يُسمَع والتطبيق مغلق.
 */
const ANDROID_ADHAN_CHANNEL = "adhan";
/**
 * ملف صوت الإشعار على iOS — يجب أن يكون مورداً داخل حزمة التطبيق
 * (سُجِّل في مشروع Xcode عبر scripts/add-xcode-resource.mjs). آبل تفرض أقل من 30 ثانية.
 */
const IOS_ADHAN_SOUND = "adhan_start.wav";

interface ScheduleItem {
  name: string;
  key?: string;
  at: string;
}

/**
 * جدولة إشعارات أذان اليوم في OneSignal لجهاز واحد بعينه (playerId المُرسل من المتصفح
 * بعد اشتراكه). الإشعار المُجدول يصل حتى لو أُغلق التطبيق — لكنه صوت تنبيه النظام القصير،
 * والأذان الصوتي الكامل يبقى وظيفة المشغّل المحلي داخل التطبيق المفتوح.
 * يتطلب على الخادم: ONESIGNAL_API_KEY وNEXT_PUBLIC_ONESIGNAL_APP_ID في متغيرات Vercel.
 */
export async function POST(req: NextRequest) {
  const apiKey = process.env.ONESIGNAL_API_KEY || "";
  const appId = process.env.NEXT_PUBLIC_ONESIGNAL_APP_ID || process.env.ONESIGNAL_APP_ID || "";
  if (!apiKey || !appId) {
    return NextResponse.json({ configured: false, scheduled: 0 }, { status: 503 });
  }

  let body: { playerId?: unknown; items?: unknown };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "invalid-json" }, { status: 400 });
  }

  const playerId = typeof body.playerId === "string" ? body.playerId.trim() : "";
  if (!playerId || playerId.length < 10 || playerId.length > 80) {
    return NextResponse.json({ error: "invalid-player" }, { status: 400 });
  }

  const rawItems = Array.isArray(body.items) ? (body.items as ScheduleItem[]) : [];
  const now = Date.now();
  const items = rawItems
    .filter((i) => i && typeof i.name === "string" && typeof i.at === "string")
    .map((i) => ({
      name: i.name.slice(0, 40),
      key: typeof i.key === "string" ? i.key.slice(0, 20) : "",
      at: i.at,
      t: new Date(i.at).getTime(),
    }))
    .filter((i) => Number.isFinite(i.t) && i.t > now + 20000 && i.t < now + 25 * 3600 * 1000)
    .slice(0, 6);

  if (items.length === 0) {
    return NextResponse.json({ configured: true, scheduled: 0 });
  }

  let scheduled = 0;
  for (const item of items) {
    try {
      const res = await fetch("https://api.onesignal.com/notifications", {
        method: "POST",
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          Authorization: `Key ${apiKey}`,
        },
        body: JSON.stringify({
          app_id: appId,
          target_channel: "push",
          include_player_ids: [playerId],
          headings: { ar: "حان وقت الصلاة", en: "Prayer time" },
          contents: {
            ar: `حان الآن وقت صلاة ${item.name} — اضغط هنا لسماع الأذان الكامل بصوت المؤذن`,
            en: `It is now time for ${item.name} — tap to hear the full adhan`,
          },
          url: `https://quran-haslol.vercel.app/prayer?adhan=${encodeURIComponent(item.key || "auto")}`,
          // الصوت المخصص — يُطبَّق على التطبيقات الأصلية فقط، ويُهمَل على دفع الويب
          ios_sound: IOS_ADHAN_SOUND,
          android_channel_id: ANDROID_ADHAN_CHANNEL,
          huawei_channel_id: ANDROID_ADHAN_CHANNEL,
          send_after: item.at,
          ttl: 900,
        }),
      });
      if (res.ok) scheduled++;
    } catch {
      /* تابع البقية */
    }
  }

  return NextResponse.json({ configured: true, scheduled });
}
