[CmdletBinding()]
param(
    [switch]$Smoke,
    [ValidateSet('en', 'zh-CN', 'zh-TW', 'ja', 'ko')][string]$SmokeLocale,
    [switch]$Shortcut,
    [ValidateRange(1, 600)][int]$WaitSeconds = 120
)
$ErrorActionPreference = 'Stop'
$isolated = $Smoke -or [bool]$SmokeLocale
$startupFailureExitCode = 3
$logPath = $null

function Write-LaunchStatus {
    param([string]$Message, [switch]$Failure)
    if ($Failure) { [Console]::Error.WriteLine($Message) }
    else { Write-Host $Message }
    if ($logPath) {
        try {
            [IO.File]::AppendAllText($logPath, ('{0:o} [launcher] {1}{2}' -f [DateTimeOffset]::Now, $Message, [Environment]::NewLine))
        } catch {
            [Console]::Error.WriteLine('Could not write the Codex Prism startup log.')
        }
    }
}

function Get-CodexMainProcess {
    Get-CimInstance -ClassName Win32_Process -Filter "Name = 'ChatGPT.exe' AND SessionId = $sessionId" | Where-Object {
        $_.ExecutablePath -ieq $executable -and $_.CommandLine -notmatch '(?:^|\s)--type(?:=|\s|$)'
    }
}

function Open-OriginalCodex($Package, [string]$Reason) {
    $manifest = Get-AppxPackageManifest -Package $Package.PackageFullName
    $application = $manifest.Package.Applications.Application | Where-Object {
        ([string]$_.Executable).Replace('/', '\') -ieq 'app\ChatGPT.exe'
    } | Select-Object -First 1
    if (!$application.Id) { throw 'Could not find the registered Codex app in its Microsoft Store package.' }
    $target = 'shell:AppsFolder\{0}!{1}' -f $Package.PackageFamilyName, $application.Id
    Write-LaunchStatus "$Reason Opening the registered Codex app."
    Start-Process -FilePath (Join-Path $env:SystemRoot 'explorer.exe') -ArgumentList $target
}

function Wait-CodexExit {
    $timer = [Diagnostics.Stopwatch]::StartNew()
    $wasClear = $false
    $waiting = $false
    do {
        $live = @(Get-CodexMainProcess)
        if ($live.Count -eq 0) {
            if ($wasClear) { return 'ready' }
            $wasClear = $true
        } else {
            $wasClear = $false
            if (-not $waiting) {
                $processIds = $live.ProcessId -join ', '
                Write-LaunchStatus "Waiting up to $WaitSeconds seconds for Codex to exit (PID $processIds)."
                if ($Shortcut) {
                    Add-Type -AssemblyName System.Windows.Forms
                    $choice = [Windows.Forms.MessageBox]::Show(
                        "Save your work first. Then click OK and quit from the Codex menu. Prism will wait up to $WaitSeconds seconds and reopen Codex.",
                        'Codex Prism', [Windows.Forms.MessageBoxButtons]::OKCancel, [Windows.Forms.MessageBoxIcon]::Information)
                    if ($choice -eq [Windows.Forms.DialogResult]::Cancel) { return 'cancelled' }
                    $timer.Restart()
                } else {
                    Write-Host 'Save your work and quit from the Codex menu. Leave this window open so Prism can reopen Codex.'
                }
                $waiting = $true
            }
        }
        Start-Sleep -Milliseconds 450
    } while ($timer.Elapsed.TotalSeconds -lt $WaitSeconds)
    return 'timeout'
}

$created = $false
$mutex = $null
try {
    if (-not $isolated) {
        $mutex = [Threading.Mutex]::new($true, 'Local\TideglassNativePrism', [ref]$created)
        if (-not $created) {
            if ($Shortcut) { exit 0 }
            throw 'Codex Prism is already running. Check the existing launcher window.'
        }
        $logDirectory = Join-Path $env:LOCALAPPDATA 'Tideglass'
        try {
            [void][IO.Directory]::CreateDirectory($logDirectory)
            $logPath = Join-Path $logDirectory 'native-launch.log'
        } catch {
            [Console]::Error.WriteLine('Could not create the Codex Prism startup log folder.')
        }
        Write-LaunchStatus 'Codex Prism launcher started.'
    }

    $compatibility = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'compatibility.json') -Raw -Encoding UTF8 | ConvertFrom-Json
    $packageFamily = '{0}_{1}' -f $compatibility.package, $compatibility.publisherId
    $package = Get-AppxPackage -Name $compatibility.package | Where-Object {
        $_.Architecture -eq 'X64' -and $_.PackageFamilyName -eq $packageFamily
    } | Sort-Object Version -Descending | Select-Object -First 1
    if (-not $package) { throw 'Install Microsoft Store Codex for Windows x64 first.' }
    $executable = Join-Path $package.InstallLocation 'app\ChatGPT.exe'
    if (-not (Test-Path -LiteralPath $executable -PathType Leaf)) { throw 'The native Codex executable was not found.' }
    if ($package.Version.ToString() -notin $compatibility.versions) {
        if ($Shortcut -and !$isolated) {
            Open-OriginalCodex $package "Prism does not support Codex $($package.Version) yet."
            exit 0
        }
        throw ('This release supports Microsoft Store Codex on Windows x64, versions {0}.' -f ($compatibility.versions -join ', '))
    }
    $node = Join-Path $package.InstallLocation 'app\resources\cua_node\bin\node.exe'
    if (-not (Test-Path -LiteralPath $node -PathType Leaf)) {
        $node = (Get-Command node.exe -ErrorAction SilentlyContinue).Source
    }
    if (-not $node) {
        if ($Shortcut -and !$isolated) {
            Open-OriginalCodex $package 'Prism could not find a Node runtime.'
            exit 0
        }
        throw 'No Node runtime was found. Repair the Codex installation or install Node.js.'
    }
    $runner = Join-Path $PSScriptRoot 'launch.cjs'
    if ($isolated) {
        & $node $runner $executable --smoke $SmokeLocale
        exit $LASTEXITCODE
    }

    $sessionId = [Diagnostics.Process]::GetCurrentProcess().SessionId
    $wait = Wait-CodexExit
    if ($wait -eq 'cancelled') { exit 0 }
    if ($wait -eq 'timeout') {
        Write-LaunchStatus 'Timed out waiting for Codex to quit. Open Codex Prism again after Codex closes.' -Failure
        exit 2
    }
    Write-LaunchStatus 'Opening Codex with Prism.'
    & $node $runner $executable $logPath
    $result = $LASTEXITCODE
    if ($Shortcut -and $result -eq $startupFailureExitCode) {
        Open-OriginalCodex $package 'Codex exited before Prism loaded.'
        exit 0
    }
    if ($result -eq 0) { Write-LaunchStatus 'Codex closed.' }
    else { Write-LaunchStatus "Codex Prism exited with code $result." -Failure }
    exit $result
} catch {
    Write-LaunchStatus $_.Exception.Message -Failure
    exit 1
} finally {
    if ($created) { $mutex.ReleaseMutex() }
    if ($mutex) { $mutex.Dispose() }
}
