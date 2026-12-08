<#
.SYNOPSIS
    Installs, registers, and runs the CyberMind Windows Endpoint Agent
    on an authorized physical Windows demo PC (DEMO-PC-01 or DEMO-PC-02).
#>
param(
    [Parameter(Mandatory=$true)]
    [string]$ServerUrl,

    [Parameter(Mandatory=$true)]
    [string]$Token,

    [switch]$RunImmediately
)

$ErrorActionPreference = "Stop"
$AgentDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$AgentScript = Join-Path $AgentDir "cybermind_agent.js"
$ConfigPath = Join-Path $AgentDir "config.json"

Write-Host "==============================================================" -ForegroundColor Cyan
Write-Host " CyberMind Windows Demo PC Agent Installer" -ForegroundColor Cyan
Write-Host "==============================================================" -ForegroundColor Cyan

$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
if (-not $nodeCmd) {
    Write-Error "Node.js 18+ is required on this Windows PC. Install from https://nodejs.org/"
    exit 1
}

@{
    serverUrl = $ServerUrl.TrimEnd('/')
    heartbeatIntervalSeconds = 5
    macAuthorized = $false
} | ConvertTo-Json | Set-Content -Path $ConfigPath -Encoding UTF8

& $nodeCmd.Source $AgentScript --token $Token --server $ServerUrl.TrimEnd('/') --enroll-only
if ($LASTEXITCODE -ne 0) {
    Write-Error "Demo PC registration failed. Check backend URL, LAN reachability, and token validity."
    exit $LASTEXITCODE
}

Write-Host "Registration succeeded! To start live monitoring run:" -ForegroundColor Green
Write-Host "  node `"$AgentScript`"" -ForegroundColor Yellow

if ($RunImmediately) {
    & $nodeCmd.Source $AgentScript
}
