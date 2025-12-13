# PowerShell script to start both backend and frontend
# Usage: .\start-dev.ps1

Write-Host "🚀 Starting development servers...`n" -ForegroundColor Cyan

# Start backend
Write-Host "📦 Starting backend server..." -ForegroundColor Yellow
$backendProcess = Start-Process -FilePath "npm" -ArgumentList "run", "dev" -WorkingDirectory "backend" -PassThru -NoNewWindow

# Wait for backend to be ready
Write-Host "⏳ Waiting for backend to start" -ForegroundColor Yellow -NoNewline
$backendReady = $false
$maxRetries = 30
$retryCount = 0

while (-not $backendReady -and $retryCount -lt $maxRetries) {
    Start-Sleep -Seconds 1
    Write-Host "." -NoNewline -ForegroundColor Yellow
    
    try {
        $response = Invoke-WebRequest -Uri "http://localhost:4000/api/health" -TimeoutSec 1 -ErrorAction SilentlyContinue
        if ($response.StatusCode -eq 200) {
            $backendReady = $true
        }
    } catch {
        # Backend not ready yet, continue waiting
    }
    
    $retryCount++
}

if (-not $backendReady) {
    Write-Host "`n❌ Backend failed to start after $maxRetries seconds" -ForegroundColor Red
    Stop-Process -Id $backendProcess.Id -Force -ErrorAction SilentlyContinue
    exit 1
}

Write-Host "`n✅ Backend is ready!`n" -ForegroundColor Green

# Start frontend
Write-Host "🎨 Starting frontend server...`n" -ForegroundColor Yellow
$frontendProcess = Start-Process -FilePath "npm" -ArgumentList "run", "dev" -WorkingDirectory "frontend" -PassThru -NoNewWindow

# Wait for user to stop
Write-Host "✅ Both servers are running!" -ForegroundColor Green
Write-Host "Press Ctrl+C to stop both servers`n" -ForegroundColor Yellow

try {
    # Keep script running
    while ($true) {
        Start-Sleep -Seconds 1
        
        # Check if processes are still running
        if ($backendProcess.HasExited -or $frontendProcess.HasExited) {
            Write-Host "`n⚠️  One of the servers has stopped" -ForegroundColor Yellow
            break
        }
    }
} catch {
    Write-Host "`n🛑 Shutting down servers...`n" -ForegroundColor Yellow
} finally {
    if (-not $backendProcess.HasExited) {
        Stop-Process -Id $backendProcess.Id -Force -ErrorAction SilentlyContinue
    }
    if (-not $frontendProcess.HasExited) {
        Stop-Process -Id $frontendProcess.Id -Force -ErrorAction SilentlyContinue
    }
    Write-Host "✅ Servers stopped" -ForegroundColor Green
}

