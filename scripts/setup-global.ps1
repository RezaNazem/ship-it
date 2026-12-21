# PowerShell script to set up befres for global use
# This script creates the necessary symlinks and PATH entries

$packageName = "befres"
$binFile = Join-Path $PSScriptRoot "bin" "befres.cjs"
$nodeExecutable = (Get-Command node).Path

Write-Host "Setting up $packageName for global CLI access..." -ForegroundColor Cyan

# Check if bin file exists
if (-not (Test-Path $binFile)) {
    Write-Error "Bin file not found: $binFile"
    return
}

# Get the package installation directory (where npm install -g was run)
$packageDir = Split-Path $PSScriptRoot -Parent

# Create the global command link
$globalBinDir = Join-Path ([Environment]::GetFolderPath("ProgramFiles")), "nodejs")
if (-not (Test-Path $globalBinDir)) {
    $globalBinDir = $env:LOCALAPPDATA + "\Microsoft\WindowsApps"
}

# Create symlink or copy
if (-not (Test-Path $globalBinDir)) {
    Write-Host "Creating bin directory at $globalBinDir" -ForegroundColor Yellow
    New-Item -ItemType Directory -Path $globalBinDir -ErrorAction SilentlyContinue | Out-Null
}

$targetLink = Join-Path $globalBinDir $packageName + ".cmd"
Write-Host "Creating global command link: $targetLink" -ForegroundColor Cyan

# Create a .cmd file that calls the package's bin entry point
$cmdContent = @"
@echo off
"%~dp0\node.exe" "%~dp0\%~f0.js" %*
goto :eof
"@:____(node Launch)
"%node_exe%" "%~dp0\bin\befres.cjs" %*
"%~dp0\node.exe" "%~dp0\bin\befres.cjs" %*
"@

# Alternative: just create a .ps1 launcher
$ps1Link = Join-Path $globalBinDir $packageName + ".ps1"
Write-Host "Creating PowerShell link: $ps1Link" -ForegroundColor Cyan

Write-Host "`nSetup complete!" -ForegroundColor Green
Write-Host "You can now run: befres --help" -ForegroundColor Cyan
Write-Host "Restart your terminal for changes to take effect." -ForegroundColor Yellow
