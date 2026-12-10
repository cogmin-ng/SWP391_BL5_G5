param(
    [ValidateRange(1024, 65535)]
    [int]$Port = 18080
)

$ErrorActionPreference = 'Stop'
$project = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$postgres = Join-Path $project '.cache/postgresql'
$executables = Join-Path $postgres 'pgsql/bin'
$cluster = Join-Path $postgres 'data'
$databaseSecret = Join-Path $postgres 'local-password'
$adminSecret = Join-Path $postgres 'platform-admin-password'
$localUser = 'komorebi_local'
$localDb = 'komorebi_platform'
$dbPort = 55432

if (-not (Test-Path -LiteralPath (Join-Path $executables 'pg_ctl.exe')) -or
    -not (Test-Path -LiteralPath (Join-Path $cluster 'PG_VERSION')) -or
    -not (Test-Path -LiteralPath $databaseSecret)) {
    throw 'Chưa tìm thấy PostgreSQL portable đã chuẩn bị. Dùng PostgreSQL 16 của bạn và xem README để đặt cấu hình profile platform.'
}

& (Join-Path $executables 'pg_isready.exe') -h 127.0.0.1 -p $dbPort -q
if ($LASTEXITCODE -ne 0) {
    $pgOptions = "-h 127.0.0.1 -p $dbPort"
    & (Join-Path $executables 'pg_ctl.exe') -D $cluster -l (Join-Path $postgres 'platform-db.log') -o $pgOptions -w start
    if ($LASTEXITCODE -ne 0) { throw 'Không khởi động được PostgreSQL cục bộ.' }
}

$env:PGPASSWORD = [IO.File]::ReadAllText($databaseSecret).Trim()
try {
    $psql = Join-Path $executables 'psql.exe'
    $dbExists = & $psql -h 127.0.0.1 -p $dbPort -U $localUser -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname = '$localDb'"
    if ($LASTEXITCODE -ne 0) { throw 'Không kết nối được PostgreSQL cục bộ với cấu hình demo.' }
    if ("$dbExists".Trim() -ne '1') {
        & (Join-Path $executables 'createdb.exe') -h 127.0.0.1 -p $dbPort -U $localUser $localDb
        if ($LASTEXITCODE -ne 0) { throw 'Không tạo được database Komorebi cục bộ.' }
    }
} finally {
    Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
}

if (-not (Test-Path -LiteralPath $adminSecret)) {
    $random = New-Object byte[] 18
    $generator = [Security.Cryptography.RandomNumberGenerator]::Create()
    try { $generator.GetBytes($random) } finally { $generator.Dispose() }
    $generated = 'K9' + [BitConverter]::ToString($random).Replace('-', '')
    [IO.File]::WriteAllText($adminSecret, $generated)
}

$env:SPRING_DATASOURCE_URL = "jdbc:postgresql://127.0.0.1:$dbPort/$localDb"
$env:SPRING_DATASOURCE_USERNAME = $localUser
$env:SPRING_DATASOURCE_PASSWORD = [IO.File]::ReadAllText($databaseSecret).Trim()
$env:JLPT_BOOTSTRAP_ADMIN_EMAIL = 'admin@komorebi.test'
$env:JLPT_BOOTSTRAP_ADMIN_PASSWORD = [IO.File]::ReadAllText($adminSecret).Trim()
try {
    & (Join-Path $PSScriptRoot 'start-demo.ps1') -Platform -Port $Port
} finally {
    Remove-Item Env:SPRING_DATASOURCE_PASSWORD,Env:JLPT_BOOTSTRAP_ADMIN_PASSWORD -ErrorAction SilentlyContinue
}
