"""إصلاح/إضافة مفاتيح Info.plist بأمان.

السبب: التضمين داخل PowerShell يشوّه الاقتباس والتعابير النمطية، فيتضرّر XML.
هنا نعمل على النص كاملاً ثم نتحقق من سلامة الختام.
"""
import re
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

PLIST = Path(__file__).resolve().parent.parent / "ios" / "App" / "App" / "Info.plist"

PERMS = {
    "NSLocationWhenInUseUsageDescription": "لتحديد اتجاه القبلة وأوقات الصلاة في موقعك",
    "NSMicrophoneUsageDescription": "لاختبار التلاوة وقياس إتقانك",
    "NSSpeechRecognitionUsageDescription": "للتعرف على تلاوتك وتصحيحها",
}

t = PLIST.read_text(encoding="utf-8")

# 1) نظّف أي أثر لفشل سابق (سلسلة \1 أو ختام مكسور)
t = re.sub(r"\\1\s*$", "", t)
t = t.rstrip()
if not t.endswith("</plist>"):
    # أعد الختام الصحيح: أغلق dict ثم plist
    if "</dict>" not in t.splitlines()[-3]:
        t += "\n</dict>\n</plist>\n"
    else:
        t += "\n</plist>\n"

# 2) أضف المفاتيح الناقصة قبل </dict> الأخير
for key, value in PERMS.items():
    if key not in t:
        block = f"\t<key>{key}</key>\n\t<string>{value}</string>\n"
        idx = t.rfind("</dict>")
        t = t[:idx] + block + t[idx:]

PLIST.write_text(t, encoding="utf-8")

# 3) تحقق من سلامة XML فعلياً
import plistlib

with open(PLIST, "rb") as f:
    data = plistlib.load(f)
print("✓ Info.plist سليم — عدد المفاتيح:", len(data))
for k in list(PERMS) + ["ITSAppUsesNonExemptEncryption", "CFBundleDisplayName", "CFBundleDevelopmentRegion"]:
    print(f"   {k} = {data.get(k, 'MISSING')!r}")
