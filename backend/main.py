"""
Quran Recitation Evaluation API
Uses tarteel-ai/whisper-base-ar-quran (Whisper fine-tuned on Quranic recitations)
via faster-whisper for CPU-efficient transcription + word-level scoring.
"""
import re
import os
# ويندوز دون صلاحيات المطور لا يدعم Symlinks في كاش HuggingFace
os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS", "1")
from pathlib import Path
from typing import Optional
import numpy as np
import soundfile as sf
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware

MODEL_DIR = Path(__file__).parent / "models"
MODEL_ID = "MaddoggProduction/whisper-l-v3-turbo-quran-lora-dataset-mix-ct2"

app = FastAPI(title="Quran Recitation API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

_rec_model = None


def ensure_recognizer():
    """تحميل النموذج عند أول استخدام (أو عند بدء التشغيل)."""
    global _rec_model
    if _rec_model is not None:
        return _rec_model
    try:
        from faster_whisper import WhisperModel
    except ImportError as e:
        raise RuntimeError(
            "faster-whisper is not installed. Run: pip install -r backend/requirements.txt"
        ) from e
    _rec_model = WhisperModel(MODEL_ID, device="cpu", compute_type="int8", download_root=str(MODEL_DIR))
    return _rec_model


def transcribe(audio: np.ndarray, sr: int) -> str:
    model = ensure_recognizer()
    if sr != 16000:
        # إعادة تشكيل بسيطة بالاستيفاء الخطي
        duration = len(audio) / sr
        target_len = int(duration * 16000)
        if target_len <= 0:
            return ""
        old_idx = np.linspace(0, len(audio) - 1, len(audio))
        new_idx = np.linspace(0, len(audio) - 1, target_len)
        audio = np.interp(new_idx, old_idx, audio).astype(np.float32)
        sr = 16000
    segments, _ = model.transcribe(
        audio,
        language="ar",
        beam_size=5,
        vad_filter=True,
        vad_parameters={"min_silence_duration_ms": 500},
    )
    return " ".join(s.text.strip() for s in segments).strip()


def normalize_arabic(text: str) -> str:
    # إزالة التشكيل والتطويل والألف الخنجرية أولاً (مخرجات النموذج مشكّلة)
    text = re.sub(r"[ً-ٰٟـ]", "", text)
    # توحيد أشكال الألف والهمزات
    text = re.sub(r"[آأإٱ]", "ا", text)
    text = text.replace("ى", "ي").replace("ة", "ه").replace("ؤ", "و").replace("ئ", "ي")
    text = re.sub(r"[^\u0600-\u06FF\s]", "", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def levenshtein(a: str, b: str) -> int:
    m, n = len(a), len(b)
    if m == 0:
        return n
    if n == 0:
        return m
    prev = list(range(n + 1))
    curr = [0] * (n + 1)
    for i in range(1, m + 1):
        curr[0] = i
        for j in range(1, n + 1):
            cost = 0 if a[i - 1] == b[j - 1] else 1
            curr[j] = min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost)
        prev, curr = curr, prev
    return prev[n]


def word_level_score(
    asr_text: str, ref_text: str
) -> list[dict]:
    asr_words = normalize_arabic(asr_text).split()
    ref_words = normalize_arabic(ref_text).split()

    results = []
    for rw in ref_words:
        best_sim = 0
        best_word = ""
        for aw in asr_words:
            if not aw:
                continue
            dist = levenshtein(rw, aw)
            sim = 1 - dist / max(len(rw), len(aw))
            if sim > best_sim:
                best_sim = sim
                best_word = aw
        status = "correct" if best_sim >= 0.7 else ("warning" if best_sim >= 0.4 else "wrong")
        results.append({
            "reference": rw,
            "detected": best_word if best_sim > 0 else "",
            "similarity": round(best_sim, 3),
            "status": status,
        })
    correct = sum(1 for r in results if r["status"] == "correct")
    return results, correct, len(ref_words)


def to_mono_float32(wav: np.ndarray) -> np.ndarray:
    if len(wav.shape) > 1:
        wav = wav.mean(axis=1)
    if wav.dtype != np.float32:
        wav = wav.astype(np.float32)
    return wav


def decode_audio(content: bytes) -> tuple[np.ndarray, int]:
    """يفك ترميز أي صيغة صوتية (wav/webm/mp4/ogg) إلى مصفوفة أحادية.

    المتصفح يرسل webm (كروم/أندرويد) أو mp4 (سفاري/آيفون) بينما
    soundfile لا يدعم إلا wav/flac/ogg — لذا نسقط على ffmpeg عند الحاجة.
    """
    import io
    # 1) المحاولة المباشرة (wav غالباً)
    try:
        wav, sr = sf.read(io.BytesIO(content))
        return to_mono_float32(wav), sr
    except Exception:
        pass
    # 2) ffmpeg المضمّن عبر imageio-ffmpeg (يعمل دون تثبيت ffmpeg على الجهاز)
    try:
        import subprocess
        import imageio_ffmpeg
        exe = imageio_ffmpeg.get_ffmpeg_exe()
        proc = subprocess.run(
            [exe, "-hide_banner", "-loglevel", "error",
             "-i", "pipe:0", "-ac", "1", "-ar", "16000", "-f", "wav", "pipe:1"],
            input=content, capture_output=True, timeout=120,
        )
        if proc.returncode == 0 and proc.stdout:
            wav, sr = sf.read(io.BytesIO(proc.stdout))
            return to_mono_float32(wav), sr
    except Exception:
        pass
    # 3) librosa كحل أخير (يحتاج ffmpeg في النظام)
    try:
        import librosa
        wav, sr = librosa.load(io.BytesIO(content), sr=16000, mono=True)
        return to_mono_float32(wav), sr
    except Exception:
        pass
    raise HTTPException(
        status_code=400,
        detail="Invalid audio file. Send wav, webm, mp4 or ogg audio.",
    )


@app.on_event("startup")
async def startup():
    global _rec_model
    try:
        ensure_recognizer()
        print(f"Model loaded: {MODEL_ID}")
    except Exception as e:
        print(f"WARNING: Model not loaded: {e}")
        print("Check internet connection (first run downloads the model)")


@app.get("/api/health")
async def health():
    ok = _rec_model is not None
    if not ok:
        try:
            ensure_recognizer()
            ok = True
        except Exception:
            ok = False
    return {
        "status": "ok",
        "model_loaded": ok,
        "model": "whisper-turbo-quran (Quran-tuned, via faster-whisper)",
    }


@app.post("/api/transcribe")
async def api_transcribe(
    audio: UploadFile = File(...),
    reference: Optional[str] = Form(None),
):
    if _rec_model is None:
        try:
            ensure_recognizer()
        except RuntimeError as e:
            raise HTTPException(status_code=503, detail=str(e))

    content = await audio.read()
    wav, sr = decode_audio(content)

    asr_text = transcribe(wav, sr)
    result = {
        "transcription": asr_text,
        "confidence": None,
    }

    if reference:
        word_scores, correct, total = word_level_score(asr_text, reference)
        result["reference"] = normalize_arabic(reference)
        result["words"] = word_scores
        result["correct"] = correct
        result["total"] = total
        result["percentage"] = round(correct / total * 100, 1) if total > 0 else 0

    return result
