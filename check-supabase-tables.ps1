# SUPABASE TABLE DIAGNOSTIC - PowerShell Version (No Emoji)
# Check all tables and show row counts

Write-Host "SUPABASE TABLE DIAGNOSTIC" -ForegroundColor Cyan
Write-Host "================================================" -ForegroundColor Cyan
Write-Host ""

# Load environment from .env.local
$envFile = ".env.local"
if (Test-Path $envFile) {
    Get-Content $envFile | Where-Object { $_ -notmatch '^#' -and $_.Trim() } | ForEach-Object {
        $parts = $_.Split('=', 2)
        if ($parts.Count -eq 2) {
            $key = $parts[0].Trim()
            $value = $parts[1].Trim()
            [Environment]::SetEnvironmentVariable($key, $value)
        }
    }
    Write-Host "[OK] Loaded .env.local" -ForegroundColor Green
}

$SUPABASE_URL = $env:VITE_SUPABASE_URL
$SUPABASE_KEY = $env:VITE_SUPABASE_KEY

if (-not $SUPABASE_URL -or -not $SUPABASE_KEY) {
    Write-Host "[ERROR] Supabase credentials not found" -ForegroundColor Red
    Write-Host "Please set VITE_SUPABASE_URL and VITE_SUPABASE_KEY in .env.local" -ForegroundColor Yellow
    exit 1
}

Write-Host "Using Supabase URL: $SUPABASE_URL" -ForegroundColor Gray
Write-Host ""

# Tables to check
$TABLES = @(
    "cscart_orders",
    "cscart_products",
    "cscart_customers",
    "calls_submit",
    "visits",
    "profiles",
    "targets",
    "analytics_quotations",
    "bnpl_orders",
    "bnpl_customers",
    "customers_import",
    "audit_logs",
    "locations",
    "orders",
    "invoices",
    "transactions"
)

Write-Host "Checking $($TABLES.Count) tables for data..." -ForegroundColor Cyan
Write-Host ""

$totalRows = 0
$tablesWithData = 0

foreach ($TABLE in $TABLES) {
    try {
        $headers = @{
            "apikey" = $SUPABASE_KEY
            "Authorization" = "Bearer $SUPABASE_KEY"
            "Content-Type" = "application/json"
        }
        
        $uri = "$SUPABASE_URL/rest/v1/$TABLE?select=count()"
        $response = Invoke-WebRequest -Uri $uri -Headers $headers -ErrorAction SilentlyContinue -TimeoutSec 5
        
        if ($response.StatusCode -eq 200) {
            $content = $response.Content | ConvertFrom-Json
            $count = $content[0].count
            
            if ($count -eq 0) {
                Write-Host "[EMPTY] $TABLE - 0 rows" -ForegroundColor Gray
            } else {
                Write-Host "[DATA] $TABLE - $count rows" -ForegroundColor Green
                $totalRows += $count
                $tablesWithData++
            }
        } else {
            Write-Host "[ERROR] $TABLE - HTTP $($response.StatusCode)" -ForegroundColor Red
        }
    }
    catch {
        Write-Host "[SKIP] $TABLE - Inaccessible" -ForegroundColor Yellow
    }
}

Write-Host ""
Write-Host "================================================" -ForegroundColor Cyan
Write-Host "SUMMARY:" -ForegroundColor Cyan
Write-Host "  Tables with data: $tablesWithData" -ForegroundColor Cyan
Write-Host "  Total rows found: $totalRows" -ForegroundColor Cyan
Write-Host ""

if ($tablesWithData -eq 0) {
    Write-Host "[WARNING] No tables with data found!" -ForegroundColor Yellow
    Write-Host "You may need to run the CS-Cart sync or populate tables manually." -ForegroundColor Yellow
} else {
    Write-Host "[OK] Data found! Check above for details." -ForegroundColor Green
}

Write-Host ""
