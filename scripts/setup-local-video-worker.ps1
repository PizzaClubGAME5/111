$ErrorActionPreference = "Stop"
$repoRoot = Split-Path -Parent $PSScriptRoot
$worker = Join-Path $repoRoot "local-worker"
Write-Host "NEXO AI X1 - Preparacion local sin servicios de pago" -ForegroundColor Cyan
$node = Get-Command node -ErrorAction SilentlyContinue
if (-not $node) { throw "Node.js 22 o superior no esta instalado." }
$major = [int]((& node --version).Trim().TrimStart('v').Split('.')[0])
if ($major -lt 22) { throw "Se requiere Node.js 22 o superior." }
$python = Read-Host "Ruta completa a python.exe del entorno de FaceFusion"
$script = Read-Host "Ruta completa a facefusion.py"
$ffprobe = Read-Host "Ruta completa a ffprobe.exe"
foreach ($file in @($python,$script,$ffprobe)) { if (-not (Test-Path -LiteralPath $file -PathType Leaf)) { throw "No existe: $file" } }
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$rng.Dispose()
$token = [Convert]::ToBase64String($bytes).TrimEnd('=').Replace('+','-').Replace('/','_')
$lines = @(
"NEXO_LOCAL_TOKEN=$token",
"NEXO_APP_ORIGIN=https://111-ashy-two.vercel.app",
"FACEFUSION_PYTHON=$($python.Replace('\','/'))",
"FACEFUSION_SCRIPT=$($script.Replace('\','/'))",
"FFPROBE_PATH=$($ffprobe.Replace('\','/'))",
"NEXO_WORK_DIR=./work"
)
Set-Content -LiteralPath (Join-Path $worker ".env") -Value $lines -Encoding ascii
Write-Host "Token local (pégalo en el campo VIDEO de NEXO; no lo compartas):" -ForegroundColor Yellow
Write-Host $token -ForegroundColor Yellow
Write-Host "También quedó guardado en local-worker/.env." -ForegroundColor Green
& $python $script --version
if ($LASTEXITCODE -ne 0) { throw "FaceFusion no pudo iniciarse. Revisa su instalacion." }
Write-Host "Preparacion lista. Ejecuta scripts\start-local-video-worker.bat" -ForegroundColor Green
