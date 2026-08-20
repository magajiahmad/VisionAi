#!/bin/bash
echo "======================================"
echo "  VisionAI Backend Setup"
echo "======================================"

cd "$(dirname "$0")"

# Create virtual environment
if [ ! -d "venv" ]; then
    echo "[1/3] Creating virtual environment..."
    python3 -m venv venv
fi

source venv/bin/activate

echo "[2/3] Installing dependencies..."
pip install --upgrade pip -q
pip install -r requirements.txt -q

echo "[3/3] Starting VisionAI API server..."
echo ""
echo "  API running at: http://localhost:8000"
echo "  API docs at:    http://localhost:8000/docs"
echo ""
uvicorn main:app --host 0.0.0.0 --port 8000 --reload