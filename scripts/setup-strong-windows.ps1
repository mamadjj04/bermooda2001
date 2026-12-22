$ErrorActionPreference = 'Stop'
$Root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
if (-not (Get-Command ollama -ErrorAction SilentlyContinue)) { throw 'ابتدا Ollama را از https://ollama.com/download نصب کن.' }
Invoke-RestMethod -Uri 'http://127.0.0.1:11434/api/tags' -TimeoutSec 5 | Out-Null
Set-Location $Root
ollama pull qwen3:4b; if ($LASTEXITCODE -ne 0) { throw 'Qwen3 4B download failed' }
ollama pull granite-code:8b; if ($LASTEXITCODE -ne 0) { throw 'Granite Code 8B download failed' }
ollama create bermooda-hi -f local/ollama/Modelfile.hi-strong; if ($LASTEXITCODE -ne 0) { throw 'Bermooda Hi build failed' }
ollama create bermooda-ask -f local/ollama/Modelfile.ask-strong; if ($LASTEXITCODE -ne 0) { throw 'Bermooda Ask build failed' }
ollama create bermooda-code -f local/ollama/Modelfile.code-strong; if ($LASTEXITCODE -ne 0) { throw 'Bermooda Code build failed' }
Write-Host '✅ Strong model profile installed. 16 GB+ RAM recommended.' -ForegroundColor Green
