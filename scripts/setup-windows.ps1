$ErrorActionPreference = 'Stop'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path

if (-not (Get-Command ollama -ErrorAction SilentlyContinue)) {
  Write-Host 'Ollama نصب نیست. آن را از https://ollama.com/download نصب کن و دوباره این اسکریپت را اجرا کن.' -ForegroundColor Yellow
  exit 1
}

$ready = $false
for ($i = 0; $i -lt 30; $i++) {
  try {
    Invoke-RestMethod -Uri 'http://127.0.0.1:11434/api/tags' -TimeoutSec 3 | Out-Null
    $ready = $true
    break
  } catch { Start-Sleep -Seconds 2 }
}
if (-not $ready) { throw 'Ollama اجرا نیست. برنامه Ollama را باز کن و دوباره تلاش کن.' }

Set-Location $Root
Write-Host 'دریافت مدل پایه Qwen3 1.7B...' -ForegroundColor Cyan
ollama pull qwen3:1.7b
if ($LASTEXITCODE -ne 0) { throw 'دریافت Qwen3 ناموفق بود.' }
Write-Host 'دریافت مدل Qwen2.5-Coder 1.5B...' -ForegroundColor Cyan
ollama pull qwen2.5-coder:1.5b
if ($LASTEXITCODE -ne 0) { throw 'دریافت Qwen2.5-Coder ناموفق بود.' }
Write-Host 'ساخت مدل‌های اختصاصی برمودا...' -ForegroundColor Cyan
ollama create bermooda-hi -f local/ollama/Modelfile.hi
if ($LASTEXITCODE -ne 0) { throw 'ساخت Bermooda Hi ناموفق بود.' }
ollama create bermooda-code -f local/ollama/Modelfile.code
if ($LASTEXITCODE -ne 0) { throw 'ساخت Bermooda Code ناموفق بود.' }
ollama create bermooda-ask -f local/ollama/Modelfile.ask
if ($LASTEXITCODE -ne 0) { throw 'ساخت Bermooda Ask ناموفق بود.' }
Write-Host '✅ موتورهای متنی برمودا نصب شدند.' -ForegroundColor Green
Write-Host 'بررسی: ollama list'
Write-Host 'برای Bermooda Picture به ComfyUI و فایل checkpoint نیاز است؛ README را بخوان.'
