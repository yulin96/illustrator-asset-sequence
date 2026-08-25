$ErrorActionPreference = 'Stop'

$source = Split-Path -Parent $MyInvocation.MyCommand.Path
$targetRoot = Join-Path $env:APPDATA 'Adobe\CEP\extensions'
$target = Join-Path $targetRoot 'com.codex.assetsequencer'

if (-not (Test-Path -LiteralPath (Join-Path $source 'CSXS\manifest.xml'))) {
    throw 'Incomplete package: CSXS\manifest.xml was not found. Extract the ZIP before installation.'
}

New-Item -ItemType Directory -Force -Path $targetRoot | Out-Null
New-Item -ItemType Directory -Force -Path $target | Out-Null

foreach ($folder in @('CSXS', 'css', 'js', 'jsx')) {
    Copy-Item -LiteralPath (Join-Path $source $folder) -Destination $target -Recurse -Force
}
Copy-Item -LiteralPath (Join-Path $source 'index.html') -Destination $target -Force

foreach ($version in 9..13) {
    $registryPath = "HKCU:\Software\Adobe\CSXS.$version"
    New-Item -Path $registryPath -Force | Out-Null
    New-ItemProperty -Path $registryPath -Name 'PlayerDebugMode' -Value '1' -PropertyType String -Force | Out-Null
}

Write-Host ''
Write-Host 'Installation completed. Restart Illustrator.' -ForegroundColor Green
Write-Host 'Open: Window > Extensions (Legacy) > Asset Sequence'
Write-Host ''
