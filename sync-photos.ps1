# Scans assets/ascii/ and assets/polaroids/ for image files and writes manifest.json
# in each folder so non-numbered camera filenames (e.g. IMG_1234.jpg) work automatically
# and include Windows Shell/EXIF date-taken, camera, and GPS metadata when available.

$ErrorActionPreference = "Stop"

Add-Type -AssemblyName System.Drawing

$scriptRoot = if ($PSScriptRoot) { $PSScriptRoot } else { Split-Path -Parent $MyInvocation.MyCommand.Path }
$assetsRoot = Join-Path $scriptRoot "assets"
$folders = @("ascii", "polaroids")
$imagePattern = '(?i)\.(jpg\.jpeg|jpe?g|png|webp)$'
$monthsShort = @("jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec")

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

function Read-ExifAsciiProp {
    param($PropMap, [int]$Id)
    if (-not $PropMap.ContainsKey($Id)) { return "" }
    try {
        return ([System.Text.Encoding]::ASCII.GetString($PropMap[$Id].Value)).Trim([char]0, ' ', "`r", "`n")
    } catch {
        return ""
    }
}

function Read-ExifDmsCoord {
    param($PropMap, [int]$CoordId, [int]$RefId)
    if (-not $PropMap.ContainsKey($CoordId)) { return $null }
    try {
        $bytes = $PropMap[$CoordId].Value
        if (-not $bytes -or $bytes.Length -lt 24) { return $null }
        $vals = @()
        for ($i = 0; $i -lt 3; $i++) {
            $num = [BitConverter]::ToUInt32($bytes, $i * 8)
            $den = [BitConverter]::ToUInt32($bytes, $i * 8 + 4)
            $vals += $(if ($den -ne 0) { $num / [double]$den } else { 0.0 })
        }
        $dec = $vals[0] + ($vals[1] / 60.0) + ($vals[2] / 3600.0)
        $ref = (Read-ExifAsciiProp -PropMap $PropMap -Id $RefId).ToUpperInvariant()
        if ($ref -eq "S" -or $ref -eq "W") { $dec = -[Math]::Abs($dec) }
        return [Math]::Round($dec, 6)
    } catch {
        return $null
    }
}

function Format-ExifTimestamp {
    param([string]$Raw)
    if ($Raw -match '^(\d{4})[:/-](\d{2})[:/-](\d{2})(?:[ T](\d{2}):(\d{2}))?') {
        $year = [int]$Matches[1]
        $month = [int]$Matches[2]
        $day = [int]$Matches[3]
        if ($year -lt 1980 -or $month -lt 1 -or $month -gt 12 -or $day -lt 1 -or $day -gt 31) {
            return ""
        }
        $dateOnly = "{0} {1:D2}, {2}" -f $monthsShort[$month - 1], $day, $year
        if ($Matches[4] -and $Matches[5]) {
            $hr24 = [int]$Matches[4]
            $min = [int]$Matches[5]
            $ampm = if ($hr24 -ge 12) { "pm" } else { "am" }
            $hr12 = $hr24 % 12
            if ($hr12 -eq 0) { $hr12 = 12 }
            return "{0} · {1:D2}:{2:D2} {3}" -f $dateOnly, $hr12, $min, $ampm
        }
        return $dateOnly
    }
    return ""
}

function Get-PhotoManifestEntry {
    param([System.IO.FileInfo]$File)
    $meta = [ordered]@{ src = $File.Name }
    $hasMeta = $false

    try {
        $img = [System.Drawing.Image]::FromFile($File.FullName)
        try {
            $propMap = @{}
            foreach ($p in $img.PropertyItems) {
                $propMap[$p.Id] = $p
            }

            $rawDate = Read-ExifAsciiProp -PropMap $propMap -Id 0x9003
            if (-not $rawDate) { $rawDate = Read-ExifAsciiProp -PropMap $propMap -Id 0x9004 }
            if (-not $rawDate) { $rawDate = Read-ExifAsciiProp -PropMap $propMap -Id 0x0132 }
            $formattedDate = Format-ExifTimestamp -Raw $rawDate
            if ($formattedDate) {
                $meta["date"] = $formattedDate
                $hasMeta = $true
            }

            $make = Read-ExifAsciiProp -PropMap $propMap -Id 0x010F
            $model = Read-ExifAsciiProp -PropMap $propMap -Id 0x0110
            if ($model -or $make) {
                $cam = if ($model -and ($model.ToLowerInvariant().StartsWith($make.ToLowerInvariant()) -or $model -match 'iPhone|Pixel')) {
                    $model.ToLowerInvariant()
                } elseif ($model -and $make) {
                    "$($make.ToLowerInvariant()) $($model.ToLowerInvariant())"
                } else {
                    ($model + $make).ToLowerInvariant()
                }
                if ($cam) {
                    $meta["camera"] = $cam
                    $hasMeta = $true
                }
            }

            $lat = Read-ExifDmsCoord -PropMap $propMap -CoordId 0x0002 -RefId 0x0001
            $lon = Read-ExifDmsCoord -PropMap $propMap -CoordId 0x0004 -RefId 0x0003
            if ($null -ne $lat -and $null -ne $lon -and ($lat -ne 0 -or $lon -ne 0)) {
                $meta["gps"] = [ordered]@{ lat = $lat; lon = $lon }
                $hasMeta = $true
            }
        } finally {
            $img.Dispose()
        }
    } catch {
        # Ignore non-EXIF files or partial headers gracefully
    }

    if (-not $hasMeta) {
        return $File.Name
    }
    return [PSCustomObject]$meta
}

foreach ($folder in $folders) {
    $dirPath = Join-Path $assetsRoot $folder
    if (-not (Test-Path -LiteralPath $dirPath)) {
        New-Item -ItemType Directory -Force -Path $dirPath | Out-Null
    }

    $files = Get-ChildItem -LiteralPath $dirPath -File |
        Where-Object { $_.Name -match $imagePattern -and $_.Name -ne "manifest.json" } |
        Sort-Object { Get-NaturalSortKey $_.Name }

    $entries = @()
    foreach ($file in $files) {
        if ($folder -eq "polaroids") {
            $entries += Get-PhotoManifestEntry -File $file
        } else {
            $entries += $file.Name
        }
    }

    $manifestPath = Join-Path $dirPath "manifest.json"
    $json = ConvertTo-Json -InputObject @($entries) -Depth 4
    $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
    [System.IO.File]::WriteAllText($manifestPath, $json + "`n", $utf8NoBom)

    Write-Host ("[{0}] wrote {1} image(s) -> {2}" -f $folder, @($entries).Count, $manifestPath)
}
