$ErrorActionPreference = "Stop"
$root = $PSScriptRoot

$jobs = @(
    Start-Process -FilePath "python" -ArgumentList "-m uvicorn main:app --host 127.0.0.1 --port 8001" -WorkingDirectory "$root\services\sandbox" -PassThru -NoNewWindow
    Start-Process -FilePath "python" -ArgumentList "-m uvicorn app.main:app --host 127.0.0.1 --port 4000" -WorkingDirectory "$root\services\labs-api" -PassThru -NoNewWindow
    Start-Process -FilePath "python" -ArgumentList "-m uvicorn learning.main:app --host 127.0.0.1 --port 8006" -WorkingDirectory "$root\services\api" -PassThru -NoNewWindow
    Start-Process -FilePath "npm.cmd" -ArgumentList "run dev -- --host 127.0.0.1 --port 5173" -WorkingDirectory "$root\apps\web" -PassThru -NoNewWindow
)

Write-Host "Started Codyssey stack:"
Write-Host "  - Web Frontend: http://127.0.0.1:5173"
Write-Host "  - Labs API:     http://127.0.0.1:4000"
Write-Host "  - Learning API: http://127.0.0.1:8006"
Write-Host "  - Sandbox:      http://127.0.0.1:8001"
Write-Host "Press Ctrl+C to stop all services."

try {
    Wait-Process -Id ($jobs | ForEach-Object { $_.Id })
} finally {
    foreach ($p in $jobs) {
        if (!$p.HasExited) {
            Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue
        }
    }
}
