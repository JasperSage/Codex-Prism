[CmdletBinding()]
param([switch]$Uninstall, [switch]$ConfirmRemoval)

$ErrorActionPreference = 'Stop'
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
$files = @(
    'LICENSE'
    'native\Install-Native.ps1'
    'native\Start-Native.ps1'
    'native\compatibility.json'
    'native\companion.css'
    'native\companion.html'
    'native\devtools.cjs'
    'native\launch.cjs'
    'native\optics.cjs'
    'native\renderer.cjs'
    'native\skin.css'
    'native\usage.cjs'
    'native\usage-view.cjs'
    '.agents\plugins\marketplace.json'
    'plugins\tideglass-activity\.codex-plugin\plugin.json'
    'plugins\tideglass-activity\hooks\hooks.json'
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
    'native'
)

function Assert-ManagedDirectory([string]$Path) {
    $absolute = [IO.Path]::GetFullPath($Path)
    if ([IO.Path]::GetDirectoryName($absolute) -ine $localRoot -or
        [IO.Path]::GetFileName($absolute) -notmatch '^(CodexPrism|\.CodexPrism-(stage|previous)-[a-f0-9]{32})$') {
        throw '浮光安装目录不在预期位置。'
    }
    foreach ($folder in @($absolute) + @($managedFolders | ForEach-Object { Join-Path $absolute $_ })) {
        $item = Get-Item -LiteralPath $folder -Force -ErrorAction SilentlyContinue
        if ($item -and ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) {
            throw "浮光安装目录包含重定向路径。$folder"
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
        Write-Host "保留目录里手动添加的文件。$Directory"
    }
}

function New-LinkInfo([string]$Path, [string]$Target, [string]$Arguments, [string]$Description) {
    [pscustomobject]@{ Path=$Path; Target=$Target; Arguments=$Arguments; Description=$Description }
}

function Test-OwnedLink($Definition) {
    $item = Get-Item -LiteralPath $Definition.Path -Force
    if ($item.PSIsContainer -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) { return $false }
    $link = $wsh.CreateShortcut($Definition.Path)
    return $link.TargetPath -ieq $Definition.Target -and [string]$link.Arguments -eq $Definition.Arguments
}

function Remove-OwnedLinks {
    foreach ($link in $links) {
        if ([IO.File]::Exists($link.Path) -and (Test-OwnedLink $link)) { [IO.File]::Delete($link.Path) }
    }
}

function Show-InstallMessage([string]$Message, [string]$Icon = 'Information') {
    if ($ConfirmRemoval) {
        Add-Type -AssemblyName System.Windows.Forms
        [void][Windows.Forms.MessageBox]::Show($Message, 'Codex Prism', 'OK', $Icon)
    } else {
        Write-Host $Message
    }
}

$created = $false
$mutex = [Threading.Mutex]::new($true, 'Local\TideglassNativePrism', [ref]$created)
try {
    if (-not $created) { throw '请先从菜单退出浮光启动的 Codex，等待浮光进程结束后重试。' }
    Assert-ManagedDirectory $installRoot
    if (-not $desktop -or -not $programs) { throw '找不到当前用户的桌面或开始菜单目录。' }
    $wsh = New-Object -ComObject WScript.Shell
    $uninstallArgs = '-NoProfile -WindowStyle Hidden -File "{0}" -Uninstall -ConfirmRemoval' -f $uninstaller
    $links = @(
        New-LinkInfo (Join-Path $desktop 'Codex Prism.lnk') $entry '' '打开原生 Codex 与浮光'
        New-LinkInfo (Join-Path $programs 'Codex Prism.lnk') $entry '' '打开原生 Codex 与浮光'
        New-LinkInfo (Join-Path $programs 'Uninstall Codex Prism.lnk') $shellPath $uninstallArgs '卸载浮光'
    )
    $hasInstall = Test-Path -LiteralPath $installRoot
    if ($hasInstall) {
        $marker = Join-Path $installRoot $markerName
        if (-not [IO.File]::Exists($marker) -or [IO.File]::ReadAllText($marker) -ne $expectedMarker) {
            throw "发现同名目录，请先检查其内容。$installRoot"
        }
    }
    if ($Uninstall) {
        if ($ConfirmRemoval) {
            Add-Type -AssemblyName System.Windows.Forms
            $confirm = [Windows.Forms.MessageBox]::Show('确定移除浮光及它创建的快捷方式？', 'Codex Prism', 'OKCancel', 'Question')
            if ($confirm -ne [Windows.Forms.DialogResult]::OK) { exit 0 }
        }
        if ($hasInstall) { Remove-ManagedFiles $installRoot }
        Remove-OwnedLinks
        Show-InstallMessage '浮光已卸载。可通过原版 Codex 图标继续使用。'
        exit 0
    }

    $compiler = Join-Path $env:SystemRoot 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
    if (-not [IO.File]::Exists($compiler)) { throw '找不到 Windows 的 .NET Framework C# 编译器。可先通过便携入口启动。' }
    $launcherSource = Join-Path $PSScriptRoot 'DesktopLauncher.cs'
    if (-not [IO.File]::Exists($launcherSource)) { throw '找不到安装源文件。请解压完整的试用包。' }
    foreach ($link in $links) {
        if ((Test-Path -LiteralPath $link.Path) -and -not (Test-OwnedLink $link)) {
            throw "该快捷方式已被其他程序使用。$($link.Path)"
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
        & $compiler /nologo /target:winexe /platform:x64 /langversion:5 /codepage:65001 '/reference:System.Windows.Forms.dll' "/out:$stagedExe" $launcherSource
        if ($LASTEXITCODE -ne 0 -or -not [IO.File]::Exists($stagedExe)) { throw '编译桌面启动器失败。' }
        [IO.File]::WriteAllText((Join-Path $stage $markerName), $expectedMarker)

        if ($hasInstall) { [IO.Directory]::Move($installRoot, $previous) }
        [IO.Directory]::Move($stage, $installRoot)
        $swapped = $true
        $app = Get-AppxPackage -Name OpenAI.Codex | Where-Object { $_.PackageFamilyName -eq 'OpenAI.Codex_2p2nqsd0c76g0' } | Select-Object -First 1
        $icon = if ($app) { (Join-Path $app.InstallLocation 'app\ChatGPT.exe') + ',0' } else { $entry + ',0' }
        foreach ($definition in $links) {
            [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($definition.Path))
            $link = $wsh.CreateShortcut($definition.Path)
            $link.TargetPath = $definition.Target
            $link.Arguments = $definition.Arguments
            $link.Description = $definition.Description
            $link.IconLocation = $icon
            $link.WorkingDirectory = $installRoot
            $link.Save()
        }
        $installed = $true
    } catch {
        if ($swapped) { [IO.Directory]::Move($installRoot, $stage) }
        if ([IO.Directory]::Exists($previous)) { [IO.Directory]::Move($previous, $installRoot) }
        elseif ($swapped -and -not $hasInstall) { Remove-OwnedLinks }
        throw
    } finally {
        Remove-ManagedFiles $stage
        if ($installed) { Remove-ManagedFiles $previous }
    }
    Show-InstallMessage '安装完成。以后从桌面或开始菜单打开 Codex Prism。'
} catch {
    if ($ConfirmRemoval) { Show-InstallMessage $_.Exception.Message 'Error' }
    else { [Console]::Error.WriteLine($_.Exception.Message) }
    exit 1
} finally {
    if ($created) { $mutex.ReleaseMutex() }
    $mutex.Dispose()
}
