#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
command -v ollama >/dev/null 2>&1 || { echo "ابتدا Ollama را نصب و اجرا کن."; exit 1; }
curl -fsS http://127.0.0.1:11434/api/tags >/dev/null || { open -a Ollama || true; sleep 5; curl -fsS http://127.0.0.1:11434/api/tags >/dev/null; }
cd "$ROOT"
echo "دریافت مدل تخصصی کدنویسی Qwen2.5-Coder 1.5B..."
ollama pull qwen2.5-coder:1.5b
echo "ساخت مجدد برمودا کد..."
ollama create bermooda-code -f local/ollama/Modelfile.code
echo "✅ برمودا کد به مدل پایه Qwen2.5-Coder 1.5B منتقل شد."
echo "برای آزمایش: ollama run bermooda-code"
