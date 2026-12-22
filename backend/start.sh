#!/usr/bin/env bash
set -e
PORT="${1:-8765}"
DIR="$(cd "$(dirname "$0")" && pwd)"

echo "=== Quran Recitation API ==="

# Virtual env
if [ ! -d "$DIR/venv" ]; then
    echo "Creating Python virtual environment..."
    python3 -m venv "$DIR/venv"
    "$DIR/venv/bin/pip" install -r "$DIR/requirements.txt"
fi

# Model
if [ ! -f "$DIR/models/onnx/model_int8.onnx" ]; then
    echo "Downloading model (~167 MB)..."
    "$DIR/venv/bin/python" "$DIR/download.py"
fi

echo "Starting server on port $PORT..."
exec "$DIR/venv/bin/uvicorn" main:app --host 0.0.0.0 --port "$PORT" --reload
