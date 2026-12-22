#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
command -v ollama >/dev/null 2>&1 || { echo "ابتدا Ollama را از https://ollama.com/download نصب کن."; exit 1; }
curl -fsS http://127.0.0.1:11434/api/tags >/dev/null 2>&1 || { open -a Ollama || true; sleep 5; }
curl -fsS http://127.0.0.1:11434/api/tags >/dev/null
cd "$ROOT"
ollama pull qwen3:4b
ollama pull granite-code:8b
ollama create bermooda-hi -f local/ollama/Modelfile.hi-strong
ollama create bermooda-ask -f local/ollama/Modelfile.ask-strong
ollama create bermooda-code -f local/ollama/Modelfile.code-strong
echo "✅ پروفایل قوی‌تر نصب شد. برای اجرای آن حداقل ۱۶ گیگابایت RAM پیشنهاد می‌شود."
