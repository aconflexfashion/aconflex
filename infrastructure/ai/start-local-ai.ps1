# ACONFLEX — Local Independent AI Startup Script (Windows PowerShell)
# Stores models on D:\ollama-models to avoid filling C:\
$ErrorActionPreference = "Stop"

$ModelsDir = "D:\ollama-models"
if (-not (Test-Path $ModelsDir)) {
  New-Item -ItemType Directory -Force -Path $ModelsDir | Out-Null
}
$env:OLLAMA_MODELS = $ModelsDir

$ollamaCmd = Get-Command ollama -ErrorAction SilentlyContinue
if (-not $ollamaCmd) {
  Write-Host "Ollama is not installed. Installing via winget..." -ForegroundColor Yellow
  winget install --id Ollama.Ollama -e --accept-package-agreements --accept-source-agreements
  $env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")
}

# Start Ollama daemon if not already responding on 11434
try {
  Invoke-RestMethod -Uri "http://127.0.0.1:11434/api/tags" -TimeoutSec 2 | Out-Null
  Write-Host "Ollama daemon is already running on http://127.0.0.1:11434" -ForegroundColor Green
} catch {
  Write-Host "Starting Ollama daemon with OLLAMA_MODELS=$ModelsDir ..." -ForegroundColor Cyan
  Start-Process -FilePath "ollama" -ArgumentList "serve" -WindowStyle Hidden
  Start-Sleep -Seconds 3
}

# Pull lightweight hardware-compatible open-source models
Write-Host "Ensuring required local models are installed..." -ForegroundColor Cyan
ollama pull qwen2.5:1.5b
ollama pull moondream
ollama pull all-minilm

Write-Host "ACONFLEX Local AI Engine is ready!" -ForegroundColor Green
