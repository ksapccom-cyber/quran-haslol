param(
    [int]$BackendPort = 8765,
    [int]$FrontendPort = 3000
)

$ErrorActionPreference = "Continue"
$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$BackendDir = Join-Path $RootDir "backend"

Write-Host "================================================" -ForegroundColor Cyan
Write-Host "  Quran Haslol - Recitation AI System" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan
Write-Host ""

# Check if backend is already running
$backendRunning = $false
try {
    $resp = Invoke-WebRequest -Uri "http://localhost:$BackendPort/api/health" -UseBasicParsing -TimeoutSec 2
    if ($resp.StatusCode -eq 200) { $backendRunning = $true }
} catch {}

if (-not $backendRunning) {
    # Check if model exists
    $modelFile = Join-Path $BackendDir "models\onnx\model_int8.onnx"
    if (-not (Test-Path $modelFile)) {
        Write-Host "⚠ Model not found. Run 'python backend/download.py' to download (~167 MB)" -ForegroundColor Yellow
        Write-Host "  Or start just the frontend with: npm run dev" -ForegroundColor Yellow
    }
    Write-Host "Starting Python backend on port $BackendPort..." -ForegroundColor Green
    $venvPython = Join-Path $BackendDir "venv\Scripts\python.exe"
    if (Test-Path $venvPython) {
        $job = Start-Job -ScriptBlock {
            param($d, $p)
            Set-Location $d
            & ".\venv\Scripts\uvicorn" main:app --host 0.0.0.0 --port $p
        } -ArgumentList $BackendDir, $BackendPort
        Start-Sleep -Seconds 3
        Write-Host "✅ Backend started (PID: $($job.Id))" -ForegroundColor Green
    } else {
        Write-Host "❌ Virtual env not found. Run: python -m venv backend\venv && pip install -r backend\requirements.txt" -ForegroundColor Red
    }
} else {
    Write-Host "✅ Backend already running on port $BackendPort" -ForegroundColor Green
}

Write-Host ""
Write-Host "Starting Next.js frontend on port $FrontendPort..." -ForegroundColor Green
Write-Host "================================================" -ForegroundColor Cyan
Write-Host ""

npm run dev -- -p $FrontendPort
