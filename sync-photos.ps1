# Scans assets/ascii/ and assets/polaroids/ for image files and writes manifest.json
# in each folder so non-numbered camera filenames (e.g. IMG_1234.jpg) work automatically.

$ErrorActionPreference = "Stop"

$scriptRoot = if ($PSScriptRoot) { $PSScriptRoot } else { Split-Path -Parent $MyInvocation.MyCommand.Path }
$assetsRoot = Join-Path $scriptRoot "assets"
$folders = @("ascii", "polaroids")
$imagePattern = '(?i)\.(jpg\.jpeg|jpe?g|png|webp)$'

function Get-NaturalSortKey {
    param([string]$Name)
    $stem = [System.IO.Path]::GetFileNameWithoutExtension($Name)
    if ($stem -match '^(\d+)$') {
        return [string]::Format("0_{0:D10}_{1}", [int64]$Matches[1], $Name.ToLowerInvariant())
    }
    if ($stem -match '(\d+)') {
        return [string]::Format("1_{0:D10}_{1}", [int64]$Matches[1], $Name.ToLowerInvariant())
    }
    return "2_" + $Name.ToLowerInvariant()
}

foreach ($folder in $folders) {
    $dirPath = Join-Path $assetsRoot $folder
    if (-not (Test-Path -LiteralPath $dirPath)) {
        New-Item -ItemType Directory -Force -Path $dirPath | Out-Null
    }

    $files = Get-ChildItem -LiteralPath $dirPath -File |
        Where-Object { $_.Name -match $imagePattern -and $_.Name -ne "manifest.json" } |
        Sort-Object { Get-NaturalSortKey $_.Name } |
        ForEach-Object { $_.Name }

    $manifestPath = Join-Path $dirPath "manifest.json"
    $json = ConvertTo-Json -InputObject @($files) -Depth 3
    $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
    [System.IO.File]::WriteAllText($manifestPath, $json + "`n", $utf8NoBom)

    Write-Host ("[{0}] wrote {1} image(s) -> {2}" -f $folder, @($files).Count, $manifestPath)
}
