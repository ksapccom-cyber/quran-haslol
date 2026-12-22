"""Download the Quran-tuned Whisper model (auto-cached under backend/models)."""
import os
# ويندوز دون صلاحيات المطور لا يدعم Symlinks — انسخ الملفات بدلاً منها
os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS", "1")
from pathlib import Path

MODEL_DIR = Path(__file__).parent / "models"
MODEL_ID = "MaddoggProduction/whisper-l-v3-turbo-quran-lora-dataset-mix-ct2"


def main():
    print("=" * 60)
    print("Downloading Quran STT model")
    print(f"Model: {MODEL_ID} (Whisper fine-tuned on Quranic recitations)")
    print("=" * 60)
    from faster_whisper import WhisperModel
    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    WhisperModel(MODEL_ID, device="cpu", compute_type="int8", download_root=str(MODEL_DIR))
    print("\nModel ready!")
    print(f"Model location: {MODEL_DIR}")


if __name__ == "__main__":
    main()
