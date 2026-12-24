"""عمليات App Store Connect عبر الـ API الرسمي.

الخطأ الشائع الذي أُصلحه هنا: توقيع ES256 في JWT يجب أن يكون R‖S خاماً (64 بايت)،
بينما مكتبات توقيع EC الافتراضية تُنتج ترميزاً DER — فترفض آبل الطلب بـ 401.
PyJWT يعالج هذا تلقائياً.

الأوامر:
    python scripts/appstoreconnect.py list-apps
    python scripts/appstoreconnect.py bundle-id
    python scripts/appstoreconnect.py create-app
"""
import sys, json, time
from pathlib import Path

import jwt as pyjwt
import requests

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

SECRETS = Path(r"C:\xampp\htdocs\dashboard\الاسرار والبيانات والتوكنات")
KEY_ID = "PXTKG9YVMX"
ISSUER_ID = "a769cae3-771f-4417-9869-cfcdd0e78f30"
TEAM_ID = "AK944MTQK9"
BUNDLE_ID = "com.ksapc.quranhaslol"
APP_NAME = "القرآن الكريم"
SKU = "com.ksapc.quranhaslol.2026"
BASE = "https://api.appstoreconnect.apple.com"

_key = (SECRETS / f"AuthKey_{KEY_ID}.p8").read_text(encoding="utf-8")


def token() -> str:
    now = int(time.time())
    return pyjwt.encode(
        {"iss": ISSUER_ID, "iat": now, "exp": now + 1200, "aud": "appstoreconnect-v1"},
        _key,
        algorithm="ES256",
        headers={"kid": KEY_ID, "typ": "JWT"},
    )


def api(method: str, path: str, body=None):
    r = requests.request(
        method,
        BASE + path,
        headers={"Authorization": f"Bearer {token()}", "Content-Type": "application/json"},
        json=body,
        timeout=60,
    )
    try:
        return r.status_code, r.json()
    except Exception:
        return r.status_code, {"raw": r.text[:400]}


def show(status, data, ok_msg):
    print("status:", status)
    if status < 400:
        print(ok_msg)
        print(json.dumps(data, ensure_ascii=False)[:600])
    else:
        print("ERROR:", json.dumps(data.get("errors", data), ensure_ascii=False)[:700])


def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""

    if cmd == "list-apps":
        s, d = api("GET", "/v1/apps?limit=20&fields[apps]=name,bundleId,sku")
        print("status:", s)
        for a in d.get("data", []):
            at = a.get("attributes", {})
            print(f"  {a['id']}  {at.get('bundleId')}  {at.get('name')}")
        if d.get("errors"):
            print("ERROR:", json.dumps(d["errors"], ensure_ascii=False)[:500])

    elif cmd == "bundle-id":
        s, d = api("POST", "/v1/bundleIds", {"data": {
            "type": "bundleIds",
            "attributes": {"identifier": BUNDLE_ID, "name": "Quran Haslol",
                           "platform": "IOS", "seedId": TEAM_ID},
        }})
        if s in (200, 201):
            print("✓ Bundle ID مسجَّل:", d["data"]["id"], d["data"]["attributes"]["identifier"])
        else:
            show(s, d, "")
            # قد يكون مسجَّلاً مسبقاً — اعرض القائمة
            s2, d2 = api("GET", f"/v1/bundleIds?filter[identifier]={BUNDLE_ID}")
            if s2 < 400 and d2.get("data"):
                print("→ موجود مسبقاً:", d2["data"][0]["id"])

    elif cmd == "create-app":
        s, d = api("POST", "/v1/apps", {"data": {
            "type": "apps",
            "attributes": {"bundleId": BUNDLE_ID, "name": APP_NAME,
                           "primaryLocale": "ar-SA", "sku": SKU},
        }})
        show(s, d, "✓ سجل التطبيق أُنشئ")

    else:
        print("الأوامر: list-apps | bundle-id | create-app")


if __name__ == "__main__":
    main()
