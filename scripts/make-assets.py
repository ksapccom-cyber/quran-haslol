"""تجهيز موارد الأيقونات وشاشة الإقلاع لتطبيقات Capacitor.

درس مهم من مشاريع سابقة: شعار كبير على خلفية متدرّجة أنتج ٢١ ميجابايت صوراً،
بينما شعار ٨٨٠ بكسل على خلفية مسطّحة أنتج ٨٫٩ ميجابايت بجودة مساوية.
"""
from PIL import Image
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RES = ROOT / "resources"
RES.mkdir(exist_ok=True)

icon = Image.open(ROOT / "public" / "icon-1024.png").convert("RGBA")
icon.save(RES / "icon.png")
print(f"icon.png  <- {icon.size}")

# شاشة الإقلاع: 2732x2732، خلفية مسطّحة بلون الهوية، شعار 880 بكسل في المنتصف
SPLASH = 2732
LOGO = 880
BG = (27, 67, 50)  # #1b4332

canvas = Image.new("RGBA", (SPLASH, SPLASH), BG + (255,))
logo = icon.resize((LOGO, LOGO), Image.LANCZOS)
pos = ((SPLASH - LOGO) // 2, (SPLASH - LOGO) // 2)
canvas.alpha_composite(logo, pos)
canvas.convert("RGB").save(RES / "splash.png")
print(f"splash.png <- {canvas.size}, logo {LOGO}px, bg #{BG[0]:02x}{BG[1]:02x}{BG[2]:02x}")

for p in (RES / "icon.png", RES / "splash.png"):
    print(f"  {p.name}: {p.stat().st_size // 1024} KB")
