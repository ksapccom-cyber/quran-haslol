# Quran Haslol - تطبيق القرآن الكريم

## تشغيل نظام تصحيح التلاوة (AI)

هذا النظام يستخدم نموذج **quran-stt-onnx** (FastConformer CTC) لتحليل التلاوة بدقة عالية.

### المتطلبات
- Python 3.10+
- Node.js 18+

### التثبيت

```bash
# 1. تثبيت متطلبات Python وإنشاء البيئة الافتراضية
cd backend
python -m venv venv
.\venv\Scripts\pip install -r requirements.txt

# 2. تحميل النموذج (~167 MB)
.\venv\Scripts\python download.py
```

### التشغيل

**الطريقة 1: سكريبت متكامل (يُشغل الخلفية والواجهة معاً)**
```bash
.\start.ps1
```

**الطريقة 2: تشغيل كل جزء يدوياً**
```bash
# نافذة 1: تشغيل الخلفية (Python API)
cd backend
.\venv\Scripts\uvicorn main:app --host 0.0.0.0 --port 8765

# نافذة 2: تشغيل الواجهة (Next.js)
npm run dev
```

### الاستخدام
1. افتح المتصفح على `http://localhost:3000`
2. اذهب إلى صفحة الاختبارات
3. اختر وضع **AI Model** لأعلى دقة في التصحيح
4. اختر السورة والآيات وابدأ التلاوة
