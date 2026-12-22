param(
    [int]$Port = 8765
)

$ErrorActionPreference = "Stop"
$BackendDir = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "=== Quran Recitation API ===" -ForegroundColor Green

# Check/Create venv (prefer Python 3.11 for library compatibility)
$VenvDir = Join-Path $BackendDir "venv"
if (-not (Test-Path $VenvDir)) {
    Write-Host "Creating Python virtual environment..." -ForegroundColor Yellow
    $PythonCmd = "python"
    try {
        & py -3.11 --version 2>$null
        if ($LASTEXITCODE -eq 0) { $PythonCmd = "py -3.11" }
    } catch { }
    if ($PythonCmd -eq "py -3.11") {
        & py -3.11 -m venv $VenvDir
    } else {
        python -m venv $VenvDir
    }
    & "$VenvDir\Scripts\pip" install -r (Join-Path $BackendDir "requirements.txt")
    if ($LASTEXITCODE -ne 0) { Write-Host "Failed to install dependencies" -ForegroundColor Red; exit 1 }
}

# Check model (faster-whisper cache under backend/models)
$ModelsDir = Join-Path $BackendDir "models"
$ModelCached = Test-Path $ModelsDir
$HasModelFiles = $false
if ($ModelCached) {
    $HasModelFiles = (Get-ChildItem -Path $ModelsDir -Recurse -File -ErrorAction SilentlyContinue | Measure-Object).Count -gt 0
}
if (-not $HasModelFiles) {
    Write-Host "Downloading Quran STT model (~150-500 MB, first run only)..." -ForegroundColor Yellow
    & "$VenvDir\Scripts\python" (Join-Path $BackendDir "download.py")
    if ($LASTEXITCODE -ne 0) { Write-Host "Failed to download model" -ForegroundColor Red; exit 1 }
}

Write-Host "Starting server on port $Port..." -ForegroundColor Green
& "$VenvDir\Scripts\uvicorn" main:app --host 0.0.0.0 --port $Port --reload
