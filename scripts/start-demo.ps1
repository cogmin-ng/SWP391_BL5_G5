param(
    [ValidateRange(1024, 65535)]
    [int]$Port = 8080,
    [switch]$Platform
)

$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$frontendDist = Join-Path $projectRoot 'frontend/dist'
$backendJar = Join-Path $projectRoot 'backend/target/jlpt-backend-0.0.1-SNAPSHOT.jar'

if (-not (Test-Path -LiteralPath (Join-Path $frontendDist 'index.html') -PathType Leaf)) {
    throw 'Chưa có frontend/dist/index.html. Hãy chạy npm.cmd run build trong frontend.'
}
if (-not (Test-Path -LiteralPath $backendJar -PathType Leaf)) {
    throw 'Chưa có JAR backend. Hãy chạy .\mvnw.cmd verify trong backend.'
}

$javaFromHome = if ($env:JAVA_HOME) { Join-Path $env:JAVA_HOME 'bin/java.exe' }
$javaCommand = if ($javaFromHome -and (Test-Path -LiteralPath $javaFromHome)) {
    $javaFromHome
} else {
    (Get-Command java.exe -ErrorAction Stop).Source
}

$javaVersion = & $javaCommand --version 2>&1
$javaMajor = [regex]::Match(($javaVersion -join ' '), '\b(?:openjdk|java)\s+(\d+)')
if ($LASTEXITCODE -ne 0 -or -not $javaMajor.Success -or [int]$javaMajor.Groups[1].Value -lt 17) {
    throw 'Hãy đặt JAVA_HOME trỏ tới JDK 17 trở lên trước khi mở demo.'
}

$frontendUri = ([uri]($frontendDist + [IO.Path]::DirectorySeparatorChar)).AbsoluteUri
Write-Host ('Demo đang khởi động tại http://127.0.0.1:' + $Port)
$springOptions = @('--server.address=127.0.0.1', "--server.port=$Port", "--spring.web.resources.static-locations=classpath:/static/,$frontendUri")
if ($Platform) {
    $springOptions += '--spring.profiles.active=platform'
}
& $javaCommand -jar $backendJar @springOptions
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
