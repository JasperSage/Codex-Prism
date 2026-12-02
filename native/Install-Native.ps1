[CmdletBinding()]
param(
    [switch]$Uninstall, [switch]$ConfirmRemoval, [switch]$ChatGPTShortcut, [switch]$Interactive, [switch]$CheckCodex,
    [ValidateRange(0, 900)][int]$WaitSeconds = 0
)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'WindowsShortcuts.ps1')
$sourceRoot = Split-Path -Parent $PSScriptRoot
$localRoot = [IO.Path]::GetFullPath($env:LOCALAPPDATA).TrimEnd('\')
$installRoot = Join-Path $localRoot 'CodexPrism'
$desktop = [Environment]::GetFolderPath('DesktopDirectory')
$programs = [Environment]::GetFolderPath('Programs')
$shellPath = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
$expectedMarker = 'CodexPrism.Windows'
$launcherName = 'Codex Prism.exe'
$markerName = '.codex-prism-install'
$entry = Join-Path $installRoot $launcherName
$uninstaller = Join-Path $installRoot 'native\Install-Native.ps1'
$updater = Join-Path $installRoot 'native\Install-Release.ps1'
$files = @(
    'LICENSE'
    'native\Install-Native.ps1'
    'native\Install-Release.ps1'
    'native\Start-Native.ps1'
    'native\WindowsShortcuts.ps1'
    'native\compatibility.json'
    'native\companion.css'
    'native\companion.html'
    'native\devtools.cjs'
    'native\i18n.cjs'
    'native\launch.cjs'
    'native\optics.cjs'
    'native\renderer.cjs'
    'native\release.json'
    'native\scene-recipes.cjs'
    'native\skin.css'
    'native\usage.cjs'
    'native\usage-view.cjs'
    'native\locales\en.json'
    'native\locales\ja.json'
    'native\locales\ko.json'
    'native\locales\zh-CN.json'
    'native\locales\zh-TW.json'
    '.agents\plugins\marketplace.json'
    'plugins\tideglass-activity\.codex-plugin\plugin.json'
    'plugins\tideglass-activity\hooks\hooks.json'
    'plugins\tideglass-activity\hooks\activity-directory.cjs'
    'plugins\tideglass-activity\hooks\report.cjs'
)
$managedFiles = @($launcherName) + $files + @($markerName)
$managedFolders = @(
    'plugins\tideglass-activity\.codex-plugin'
    'plugins\tideglass-activity\hooks'
    'plugins\tideglass-activity'
    '.agents\plugins'
    'plugins'
    '.agents'
    'native\locales'
    'native'
    'shortcuts'
)

function Assert-ManagedDirectory([string]$Path) {
    $absolute = [IO.Path]::GetFullPath($Path)
    if ([IO.Path]::GetDirectoryName($absolute) -ine $localRoot -or
        [IO.Path]::GetFileName($absolute) -notmatch '^(CodexPrism|\.CodexPrism-(stage|previous)-[a-f0-9]{32})$') {
        throw 'The Codex Prism install folder is outside the expected location.'
    }
    foreach ($folder in @($absolute) + @($managedFolders | ForEach-Object { Join-Path $absolute $_ })) {
        $item = Get-Item -LiteralPath $folder -Force -ErrorAction SilentlyContinue
        if ($item -and ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
            throw "The Codex Prism install folder includes a redirected path. $folder"
        }
    }
}

function Remove-ManagedFiles([string]$Directory) {
    if (-not [IO.Directory]::Exists($Directory)) { return }
    Assert-ManagedDirectory $Directory
    foreach ($file in $managedFiles) {
        $path = Join-Path $Directory $file
        if ([IO.File]::Exists($path)) { [IO.File]::Delete($path) }
    }
    foreach ($folder in $managedFolders) {
        $path = Join-Path $Directory $folder
        if ([IO.Directory]::Exists($path) -and [IO.Directory]::GetFileSystemEntries($path).Length -eq 0) {
            [IO.Directory]::Delete($path)
        }
    }
    if ([IO.Directory]::GetFileSystemEntries($Directory).Length -eq 0) {
        [IO.Directory]::Delete($Directory)
    } else {
        Write-Host "Your added files are still in $Directory."
    }
}

function Move-ManagedDirectory([string]$Source, [string]$Destination) {
    Assert-ManagedDirectory $Source
    Assert-ManagedDirectory $Destination
    for ($attempt = 1; $attempt -le 5; $attempt++) {
        try {
            [IO.Directory]::Move($Source, $Destination)
            return
        } catch {
            $code = $_.Exception.InnerException.HResult -band 0xffff
            if ($attempt -eq 5 -or $code -notin @(5, 32, 33)) { throw }
            Start-Sleep -Milliseconds (250 * $attempt)
        }
    }
}

function New-LinkInfo([string]$Path, [string]$Target, [string]$Arguments, [string]$Description) {
    [pscustomobject]@{ Path=$Path; Target=$Target; Arguments=$Arguments; Description=$Description }
}

function Test-OwnedLink($Definition) {
    return Test-PrismShortcutTarget $wsh $Definition.Path $Definition.Target $Definition.Arguments
}

function Remove-OwnedLinks {
    foreach ($link in $links) {
        if ([IO.File]::Exists($link.Path) -and (Test-OwnedLink $link)) { [IO.File]::Delete($link.Path) }
    }
}

function Show-InstallMessage([string]$Message, [string]$Icon = 'Information') {
    if ($ConfirmRemoval -or $Interactive) {
        Add-Type -AssemblyName System.Windows.Forms
        [void][Windows.Forms.MessageBox]::Show($Message, 'Codex Prism', 'OK', $Icon)
    } else {
        Write-Host $Message
    }
}

$locked = $false
$mutex = [Threading.Mutex]::new($false, 'Local\TideglassNativePrism')
try {
    try { $locked = $mutex.WaitOne([TimeSpan]::FromSeconds($WaitSeconds)) }
    catch [Threading.AbandonedMutexException] { $locked = $true }
    if (-not $locked) { throw 'Quit Codex from its menu and run the installer again.' }
    Assert-ManagedDirectory $installRoot
    if (-not $desktop -or -not $programs) { throw 'Could not find your desktop or Start menu folder.' }
    $wsh = New-Object -ComObject WScript.Shell
    $codexLinks = foreach ($folder in @(@{Name='desktop'; Path=$desktop}, @{Name='start'; Path=$programs})) {
        foreach ($name in @('Codex', 'ChatGPT')) {
            [pscustomobject]@{
                Name = $name
                Desktop = $folder.Name -eq 'desktop'
                Path = Join-Path $folder.Path "$name.lnk"
                Backup = 'shortcuts\{0}-{1}.lnk' -f $folder.Name, $name
            }
        }
    }
    $managedFiles += $codexLinks.Backup
    $uninstallArgs = '-NoProfile -WindowStyle Hidden -File "{0}" -Uninstall -ConfirmRemoval' -f $uninstaller
    $updateArgs = '-NoProfile -WindowStyle Hidden -File "{0}" -Interactive' -f $updater
    $links = @(
        New-LinkInfo (Join-Path $desktop 'Codex Prism.lnk') $entry '' 'Open native Codex with Prism'
        New-LinkInfo (Join-Path $programs 'Codex Prism.lnk') $entry '' 'Open native Codex with Prism'
        New-LinkInfo (Join-Path $programs 'Update Codex Prism.lnk') $shellPath $updateArgs 'Check for and install Codex Prism updates'
        New-LinkInfo (Join-Path $programs 'Uninstall Codex Prism.lnk') $shellPath $uninstallArgs 'Uninstall Codex Prism'
    )
    $hasInstall = Test-Path -LiteralPath $installRoot
    if ($hasInstall) {
        $marker = Join-Path $installRoot $markerName
        if (-not [IO.File]::Exists($marker) -or [IO.File]::ReadAllText($marker) -ne $expectedMarker) {
            throw "A folder with the same name already exists. Check its contents at $installRoot."
        }
    }
    if ($Uninstall -and $ConfirmRemoval) {
        Add-Type -AssemblyName System.Windows.Forms
        $confirm = [Windows.Forms.MessageBox]::Show('Uninstall Codex Prism and remove its shortcuts?', 'Codex Prism', 'OKCancel', 'Question')
        if ($confirm -ne [Windows.Forms.DialogResult]::OK) { exit 0 }
    }
    if (-not $Uninstall) {
        $app = Get-AppxPackage -Name OpenAI.Codex | Where-Object {
            $_.Architecture -eq 'X64' -and $_.PackageFamilyName -eq 'OpenAI.Codex_2p2nqsd0c76g0'
        } | Sort-Object Version -Descending | Select-Object -First 1
        $codex = if ($app) { Join-Path $app.InstallLocation 'app\ChatGPT.exe' }
        if (($Interactive -or $CheckCodex) -and -not $hasInstall) {
            if (-not $codex -or -not [IO.File]::Exists($codex)) {
                throw 'Install Microsoft Store Codex for Windows x64 before installing Prism.'
            }
            $compatibility = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'compatibility.json') -Raw | ConvertFrom-Json
            if ($app.Version.ToString() -notin $compatibility.versions) {
                throw "Codex $($app.Version) is outside the compatibility list for this release. See native/compatibility.json."
            }
        }
        if ($Interactive -and -not $hasInstall) {
            Add-Type -AssemblyName System.Windows.Forms
            $confirm = [Windows.Forms.MessageBox]::Show(
                'Install Codex Prism and add a ChatGPT desktop shortcut that opens it? Choose No for a separate Codex Prism shortcut, or Cancel to exit.',
                'Install Codex Prism', 'YesNoCancel', 'Question', 'Button2')
            if ($confirm -eq [Windows.Forms.DialogResult]::Cancel) { exit 0 }
            $ChatGPTShortcut = $confirm -eq [Windows.Forms.DialogResult]::Yes
        }
    }
    $chatGPTLinks = @($codexLinks | Where-Object Name -eq 'ChatGPT')
    $keepChatGPTLinks = @()
    if ($hasInstall -and !$Uninstall) {
        $keepChatGPTLinks = @($chatGPTLinks | Where-Object { Test-PrismChatGPTShortcut $wsh $_.Path $entry })
    }
    if ($hasInstall) {
        foreach ($shortcut in $codexLinks) {
            if ($keepChatGPTLinks -contains $shortcut) { continue }
            Restore-PrismCodexShortcut $wsh $shortcut.Path (Join-Path $installRoot $shortcut.Backup) $entry
        }
    }
    if ($Uninstall) {
        if ($hasInstall) { Remove-ManagedFiles $installRoot }
        Remove-OwnedLinks
        Show-InstallMessage 'Codex Prism was removed. You can open Codex from its original shortcut.'
        exit 0
    }

    $compiler = Join-Path $env:SystemRoot 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
    if (-not [IO.File]::Exists($compiler)) { throw 'The .NET Framework C# compiler was not found. Try Start-Native-Prism.cmd to launch in portable mode.' }
    $launcherSource = Join-Path $PSScriptRoot 'DesktopLauncher.cs'
    $taskbarSource = Join-Path $PSScriptRoot 'WindowsTaskbar.cs'
    $launcherIcon = Join-Path $PSScriptRoot 'Prism.ico'
    if (@($launcherSource, $taskbarSource, $launcherIcon) | Where-Object { -not [IO.File]::Exists($_) }) {
        throw 'The installer source files are missing. Extract the complete release archive.'
    }
    Add-Type -Path $taskbarSource
    foreach ($link in $links) {
        if ((Test-Path -LiteralPath $link.Path) -and -not (Test-OwnedLink $link)) {
            throw "Another application is using this shortcut. $($link.Path)"
        }
    }

    $operation = [Guid]::NewGuid().ToString('N')
    $stage = Join-Path $localRoot ('.CodexPrism-stage-' + $operation)
    $previous = Join-Path $localRoot ('.CodexPrism-previous-' + $operation)
    Assert-ManagedDirectory $stage
    Assert-ManagedDirectory $previous
    $stagedExe = Join-Path $stage $launcherName
    $swapped = $false
    $installed = $false
    try {
        foreach ($file in $files) {
            $target = Join-Path $stage $file
            [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($target))
            Copy-Item -LiteralPath (Join-Path $sourceRoot $file) -Destination $target
        }
        foreach ($shortcut in $keepChatGPTLinks) {
            $backup = Get-Item -LiteralPath (Join-Path $installRoot $shortcut.Backup) -Force -ErrorAction SilentlyContinue
            if (!$backup -or $backup.PSIsContainer -or ($backup.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
                throw "Could not keep the original shortcut for $($shortcut.Path)"
            }
            $destination = Join-Path $stage $shortcut.Backup
            [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($destination))
            [IO.File]::Copy($backup.FullName, $destination)
        }
        & $compiler /nologo /target:winexe /platform:x64 /langversion:5 /codepage:65001 '/reference:System.Windows.Forms.dll' "/out:$stagedExe" "/win32icon:$launcherIcon" $launcherSource $taskbarSource
        if ($LASTEXITCODE -ne 0 -or -not [IO.File]::Exists($stagedExe)) { throw 'Could not compile the desktop launcher.' }
        [IO.File]::WriteAllText((Join-Path $stage $markerName), $expectedMarker)

        if ($hasInstall) { Move-ManagedDirectory $installRoot $previous }
        Move-ManagedDirectory $stage $installRoot
        $swapped = $true
        foreach ($definition in $links) {
            [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($definition.Path))
            $link = $wsh.CreateShortcut($definition.Path)
            $link.TargetPath = $definition.Target
            $link.Arguments = $definition.Arguments
            $link.Description = $definition.Description
            $link.IconLocation = "$entry,0"
            $link.WorkingDirectory = if ($definition.Target -eq $entry) { $installRoot } else { $localRoot }
            $link.Save()
            if ($definition.Target -eq $entry) { [WindowsTaskbar]::SetShortcutIdentity($definition.Path, $false) }
        }
        $installed = $true
    } catch {
        if ($swapped) { Move-ManagedDirectory $installRoot $stage }
        if ([IO.Directory]::Exists($previous)) { Move-ManagedDirectory $previous $installRoot }
        elseif ($swapped -and -not $hasInstall) { Remove-OwnedLinks }
        throw
    } finally {
        Remove-ManagedFiles $stage
        if ($installed) { Remove-ManagedFiles $previous }
    }
    $canCreateChatGPTLinks = $codex -and [IO.File]::Exists($codex)
    if ($keepChatGPTLinks.Count -or ($ChatGPTShortcut -and $canCreateChatGPTLinks)) {
        $template = Join-Path $programs 'ChatGPT.lnk'
        $savedStart = Join-Path $installRoot 'shortcuts\start-ChatGPT.lnk'
        if (Test-PrismShortcutTarget $wsh $savedStart $codex) { $template = $savedStart }
        foreach ($shortcut in $chatGPTLinks) {
            try {
                if ($canCreateChatGPTLinks) {
                    Set-PrismChatGPTShortcut -Shell $wsh -Path $shortcut.Path -Backup (Join-Path $installRoot $shortcut.Backup) `
                        -Codex $codex -Launcher $entry -Create:$shortcut.Desktop -Template $template
                }
                if (Test-PrismChatGPTShortcut $wsh $shortcut.Path $entry) {
                    [WindowsTaskbar]::SetShortcutIdentity($shortcut.Path, $true)
                }
            } catch {
                Write-Warning $_.Exception.Message
            }
        }
    }
    Show-InstallMessage 'Installation complete. Open Codex Prism from the desktop or Start menu.'
} catch {
    if ($ConfirmRemoval -or $Interactive) { Show-InstallMessage $_.Exception.Message 'Error' }
    else { [Console]::Error.WriteLine($_.Exception.Message) }
    exit 1
} finally {
    if ($locked) { $mutex.ReleaseMutex() }
    $mutex.Dispose()
}
