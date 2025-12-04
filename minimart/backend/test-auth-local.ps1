# Test Authentication Locally
# Run this script to test the login endpoint

Write-Host "Testing /api/auth/login endpoint..." -ForegroundColor Cyan
Write-Host ""

$body = @{
    username = "admin"
    password = "admin123"
} | ConvertTo-Json

try {
    $response = Invoke-RestMethod -Uri "http://localhost:4000/api/auth/login" `
        -Method POST `
        -ContentType "application/json" `
        -Body $body `
        -ErrorAction Stop

    Write-Host "✅ Login successful!" -ForegroundColor Green
    Write-Host ""
    Write-Host "Response:" -ForegroundColor Yellow
    $response | ConvertTo-Json -Depth 3
    Write-Host ""
    Write-Host "Token (first 50 chars): $($response.token.Substring(0, 50))..." -ForegroundColor Gray
} catch {
    Write-Host "❌ Error:" -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    
    if ($_.Exception.Response) {
        $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
        $responseBody = $reader.ReadToEnd()
        Write-Host "Response body: $responseBody" -ForegroundColor Yellow
    }
    
    Write-Host ""
    Write-Host "Make sure:" -ForegroundColor Yellow
    Write-Host "1. Backend server is running (npm run dev)" -ForegroundColor Yellow
    Write-Host "2. Server is on http://localhost:4000" -ForegroundColor Yellow
    Write-Host "3. Admin user exists (npm run seed:admin)" -ForegroundColor Yellow
}

