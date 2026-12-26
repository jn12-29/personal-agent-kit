param(
    [Parameter(Position = 0)]
    [string]$Url
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

if ([string]::IsNullOrWhiteSpace($Url)) {
    $Url = Read-Host "ntfy topic URL"
}
if ([string]::IsNullOrWhiteSpace($Url)) {
    throw "A topic URL is required."
}

$configDir = Join-Path $HOME ".config/personal-agent-kit"
New-Item -ItemType Directory -Path $configDir -Force | Out-Null
$configPath = Join-Path $configDir "notify-url"
[IO.File]::WriteAllText($configPath, $Url.Trim() + [Environment]::NewLine, [Text.UTF8Encoding]::new($false))
Write-Output "Notification URL saved to $configPath"
