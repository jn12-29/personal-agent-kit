param(
    [Parameter(Position = 0)]
    [string]$Title = "Agent",
    [Parameter(Position = 1)]
    [string]$Message = "Needs your attention"
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$notifyUrl = (Get-Content -LiteralPath (Join-Path $HOME ".config/personal-agent-kit/notify-url") -Raw).Trim()
$encodedTitle = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($Title))
$headers = @{ Title = "=?UTF-8?B?${encodedTitle}?="; Priority = "high" }
$body = [Text.Encoding]::UTF8.GetBytes($Message)
Invoke-RestMethod -Method Post -Uri $notifyUrl -Headers $headers -Body $body -ContentType "text/plain; charset=utf-8" -TimeoutSec 15 | Out-Null
