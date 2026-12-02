[CmdletBinding()]
param([Parameter(Mandatory)][string]$Package, [Parameter(Mandatory)][string]$Version)

$ErrorActionPreference = 'Stop'
$install = Join-Path $env:LOCALAPPDATA 'CodexPrism'
$manifestPath = Join-Path $install 'native\release.json'
$updatePath = Join-Path $install 'native\Install-Release.ps1'
$fixturePath = (Resolve-Path -LiteralPath $Package).Path
$releaseHash = (Get-FileHash -LiteralPath $fixturePath -Algorithm SHA256).Hash.ToLowerInvariant()
$fixture = [pscustomobject]@{
    schema = 1
    version = $Version
    channel = 'stable'
    asset = 'Codex-Prism-Windows-x64.zip'
    sha256 = '0' * 64
    bytes = (Get-Item -LiteralPath $fixturePath).Length
    requests = 0
}

function Invoke-RestMethod($Uri, [switch]$UseBasicParsing, $TimeoutSec, $MaximumRedirection) {
    if ($Uri -cne 'https://raw.githubusercontent.com/JasperSage/Codex-Prism/release-index/windows.json') { throw 'Unexpected release index URL.' }
    $fixture
}

function Invoke-WebRequest($Uri, $OutFile, [switch]$UseBasicParsing, $TimeoutSec, $MaximumRedirection) {
    if ($Uri -cne "https://github.com/JasperSage/Codex-Prism/releases/download/v$Version/$($fixture.asset)") {
        throw 'Unexpected Windows download URL.'
    }
    $fixture.requests++
    [IO.File]::Copy($fixturePath, $OutFile)
}

function Invoke-PrismUpdateWithoutHashCmdlet {
    function Get-FileHash { throw 'The updater must not depend on the PowerShell hash cmdlet.' }
    & $updatePath
}

$cwd = Get-Location
try {
    $before = (Get-FileHash -LiteralPath (Join-Path $install 'Codex Prism.exe')).Hash
    Set-Content -LiteralPath $manifestPath -Encoding ascii -Value '{"version":"0.0.0","channel":"stable"}'
    Invoke-PrismUpdateWithoutHashCmdlet
    if ($LASTEXITCODE -ne 1 -or (Get-Content -LiteralPath $manifestPath -Raw | ConvertFrom-Json).version -ne '0.0.0' -or
        (Get-FileHash -LiteralPath (Join-Path $install 'Codex Prism.exe')).Hash -ne $before) {
        throw 'The Windows updater applied an asset with an invalid digest.'
    }
    $fixture.sha256 = $releaseHash
    Invoke-PrismUpdateWithoutHashCmdlet
    if ($LASTEXITCODE -ne 0 -or (Get-Content -LiteralPath $manifestPath -Raw | ConvertFrom-Json).version -ne $Version) {
        throw 'The verified Windows release was not installed.'
    }
    Invoke-PrismUpdateWithoutHashCmdlet
    if ($LASTEXITCODE -ne 0 -or $fixture.requests -ne 2) { throw 'An up-to-date install downloaded an unnecessary package.' }
} finally {
    Set-Location $cwd
    [Environment]::CurrentDirectory = $cwd.Path
}
