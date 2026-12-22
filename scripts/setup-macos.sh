#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

if ! command -v ollama >/dev/null 2>&1; then
  echo "Ollama نصب نیست. نسخه macOS را از https://ollama.com/download دریافت و نصب کن."
  echo "در مک‌های Intel، Ollama فقط از CPU استفاده می‌کند؛ سرعت به دستگاه وابسته است."
  exit 1
fi

if ! curl -fsS http://127.0.0.1:11434/api/tags >/dev/null 2>&1; then
  open -a Ollama >/dev/null 2>&1 || true
  echo "در انتظار اجرای Ollama..."
  for _ in {1..30}; do
    if curl -fsS http://127.0.0.1:11434/api/tags >/dev/null 2>&1; then break; fi
    sleep 2
  done
fi
curl -fsS http://127.0.0.1:11434/api/tags >/dev/null || { echo "Ollama اجرا نشد. برنامه Ollama را باز کن و دوباره تلاش کن."; exit 1; }

cd "$ROOT"
echo "دریافت مدل پایه عمومی Qwen3 1.7B (حدود 1.4 GB)..."
ollama pull qwen3:1.7b
echo "دریافت مدل پایه کدنویسی Qwen2.5-Coder 1.5B (حدود 1 GB)..."
ollama pull qwen2.5-coder:1.5b
echo "ساخت مدل‌های اختصاصی برمودا..."
ollama create bermooda-hi -f local/ollama/Modelfile.hi
ollama create bermooda-code -f local/ollama/Modelfile.code
ollama create bermooda-ask -f local/ollama/Modelfile.ask

echo
echo "✅ موتورهای متنی برمودا نصب شدند."
echo "بررسی: ollama list"
echo "تصویرساز محلی جداگانه به ComfyUI و checkpoint نیاز دارد؛ راهنما در README است."
