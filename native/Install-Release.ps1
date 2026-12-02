[CmdletBinding()]
param(
    [switch]$Install, [switch]$ChatGPTShortcut, [switch]$Interactive,
    [ValidateRange(0, 900)][int]$WaitSeconds = 0
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$repository = 'JasperSage/Codex-Prism'
$asset = 'Codex-Prism-Windows-x64.zip'
$localRoot = [Environment]::GetFolderPath('LocalApplicationData')
$installRoot = Join-Path $localRoot 'CodexPrism'
$versionFile = Join-Path $installRoot 'native\release.json'
$shell = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
$scratch = $null
$owned = $false
$updateLock = [Threading.Mutex]::new($true, 'Local\CodexPrismReleaseUpdate', [ref]$owned)

function Show-UpdateResult([string]$Message, [string]$Icon = 'Information') {
    if ($Interactive) {
        Add-Type -AssemblyName System.Windows.Forms
        [void][Windows.Forms.MessageBox]::Show($Message, 'Codex Prism', 'OK', $Icon)
    } else {
        Write-Host $Message
    }
}

function Read-PrismVersion([string]$Value) {
    if ($Value -cnotmatch '^(0|[1-9][0-9]{0,5})\.(0|[1-9][0-9]{0,5})\.(0|[1-9][0-9]{0,5})$') {
        throw 'The release has an invalid Windows version.'
    }
    return [Version]$Value
}

function Get-PrismSha256([string]$File) {
    $stream = [IO.File]::OpenRead($File)
    $sha = [Security.Cryptography.SHA256]::Create()
    try {
        return ([BitConverter]::ToString($sha.ComputeHash($stream))).Replace('-', '').ToLowerInvariant()
    } finally {
        $sha.Dispose()
        $stream.Dispose()
    }
}

function Expand-PrismPackage([string]$Archive, [string]$Destination) {
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $package = [IO.Compression.ZipFile]::OpenRead($Archive)
    try {
        $total = 0L
        $paths = [Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
        foreach ($entry in $package.Entries) {
            $relative = $entry.FullName.TrimEnd('/')
            if ($entry.FullName -cnotmatch '^Codex-Prism/(?:[a-zA-Z0-9._-]+/)*[a-zA-Z0-9._-]*$' -or
                $relative -match '(^|/)\.{1,2}(/|$)' -or !$paths.Add($relative)) {
                throw 'The Windows ZIP contains an unexpected file path.'
            }
            $total += $entry.Length
        }
        if ($total -gt 256MB -or $package.Entries.Count -gt 1000) { throw 'The Windows ZIP is too large.' }
        [IO.Compression.ZipFileExtensions]::ExtractToDirectory($package, $Destination)
    } finally {
        $package.Dispose()
    }
}

try {
    if (!$owned) { throw 'A Codex Prism update is already running.' }
    [Environment]::CurrentDirectory = $localRoot
    Set-Location -LiteralPath $localRoot
    $existing = Get-Item -LiteralPath $installRoot -Force -ErrorAction SilentlyContinue
    $current = [Version]'0.0.0'
    $currentText = "$current"
    $preview = $false
    if ($existing) {
        $marker = Join-Path $installRoot '.codex-prism-install'
        if (!$existing.PSIsContainer -or ($existing.Attributes -band [IO.FileAttributes]::ReparsePoint) -or
            ![IO.File]::Exists($marker) -or [IO.File]::ReadAllText($marker) -cne 'CodexPrism.Windows') {
            throw "Check the existing folder at $installRoot before installing Prism."
        }
        if ([IO.File]::Exists($versionFile)) {
            $installed = Get-Content -LiteralPath $versionFile -Raw | ConvertFrom-Json
            if ($installed.channel -eq 'stable') {
                $current = Read-PrismVersion $installed.version
                $currentText = $installed.version
            } elseif ($installed.channel -eq 'preview' -and $installed.version -cmatch '^(.+)-beta\.[1-9][0-9]{0,5}$') {
                $current = Read-PrismVersion $Matches[1]
                $currentText = $installed.version
                $preview = $true
            } elseif (!$Install) {
                throw 'Install the Windows release ZIP to use updates from a development build.'
            }
        }
    } elseif (!$Install) {
        throw 'Install Codex Prism first.'
    } elseif (![Environment]::Is64BitOperatingSystem -or !(Get-AppxPackage -Name OpenAI.Codex | Where-Object {
        $_.Architecture -eq 'X64' -and $_.PackageFamilyName -eq 'OpenAI.Codex_2p2nqsd0c76g0'
    })) {
        throw 'Install Microsoft Store Codex for Windows x64 before installing Prism.'
    }

    Write-Host 'Checking the Windows release of Codex Prism...'
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    $manifestUrl = "https://raw.githubusercontent.com/$repository/release-index/windows.json"
    $release = Invoke-RestMethod -UseBasicParsing -TimeoutSec 30 -MaximumRedirection 0 -Uri $manifestUrl
    if ($release.schema -ne 1 -or $release.asset -cne $asset -or $release.channel -cne 'stable' -or
        $release.sha256 -cnotmatch '^[a-f0-9]{64}$' -or $release.bytes -lt 1 -or $release.bytes -gt 256MB) {
        throw 'The Windows release index is invalid.'
    }
    $next = Read-PrismVersion $release.version
    if ($next -lt $current -or ($next -eq $current -and !$preview)) {
        Show-UpdateResult "Codex Prism $currentText is up to date."
        exit 0
    }

    $scratch = Join-Path ([IO.Path]::GetTempPath()) ('codex-prism-update-' + [Guid]::NewGuid().ToString('N'))
    $null = [IO.Directory]::CreateDirectory($scratch)
    $zip = Join-Path $scratch $asset
    $download = "https://github.com/$repository/releases/download/v$next/$asset"
    Write-Host "Downloading Codex Prism $next..."
    Invoke-WebRequest -UseBasicParsing -TimeoutSec 120 -MaximumRedirection 4 -Uri $download -OutFile $zip
    if ((Get-Item -LiteralPath $zip).Length -ne $release.bytes -or
        (Get-PrismSha256 $zip) -cne $release.sha256) {
        throw 'The downloaded ZIP failed its SHA-256 verification. Try the update again.'
    }
    $expanded = Join-Path $scratch 'package'
    Expand-PrismPackage $zip $expanded
    $packageRoot = Join-Path $expanded 'Codex-Prism'
    $payload = Get-Content -LiteralPath (Join-Path $packageRoot 'native\release.json') -Raw | ConvertFrom-Json
    if ($payload.version -cne "$next" -or $payload.channel -cne 'stable') {
        throw 'The downloaded ZIP reports a different release version.'
    }

    $active = $null
    if ($Interactive -and [Threading.Mutex]::TryOpenExisting('Local\TideglassNativePrism', [ref]$active)) {
        $active.Dispose()
        Add-Type -AssemblyName System.Windows.Forms
        $choice = [Windows.Forms.MessageBox]::Show(
            "Codex Prism $next is ready. Quit Codex from its menu when you finish. Prism will wait up to 10 minutes and install the update.",
            'Codex Prism', 'OKCancel', 'Information')
        if ($choice -ne [Windows.Forms.DialogResult]::OK) { exit 0 }
        $WaitSeconds = 600
    }
    $installer = Join-Path $packageRoot 'native\Install-Native.ps1'
    $options = @('-NoProfile', '-NonInteractive', '-File', $installer, '-WaitSeconds', $WaitSeconds)
    if ($Install) { $options += '-CheckCodex' }
    if ($ChatGPTShortcut) { $options += '-ChatGPTShortcut' }
    $messages = & $shell @options 2>&1
    if ($LASTEXITCODE -ne 0) { throw ($messages -join "`n") }
    $messages | Write-Host
    Show-UpdateResult "Codex Prism $next is ready. Open Codex Prism as usual."
} catch {
    if ($Interactive) { Show-UpdateResult $_.Exception.Message 'Error' }
    else { [Console]::Error.WriteLine($_.Exception.Message) }
    exit 1
} finally {
    if ($scratch -and [IO.Directory]::Exists($scratch) -and
        [IO.Path]::GetDirectoryName([IO.Path]::GetFullPath($scratch)) -eq [IO.Path]::GetFullPath([IO.Path]::GetTempPath()).TrimEnd('\') -and
        [IO.Path]::GetFileName($scratch) -match '^codex-prism-update-[a-f0-9]{32}$') {
        Remove-Item -LiteralPath $scratch -Recurse -Force -ErrorAction SilentlyContinue
    }
    if ($owned) { $updateLock.ReleaseMutex() }
    $updateLock.Dispose()
}
