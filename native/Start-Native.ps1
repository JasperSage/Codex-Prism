[CmdletBinding()]
param(
    [switch]$Smoke,
    [ValidateRange(1, 600)][int]$WaitSeconds = 120
)
$ErrorActionPreference = 'Stop'
$logPath = $null

function Write-LaunchStatus {
    param([string]$Message, [switch]$Failure)
    if ($Failure) { [Console]::Error.WriteLine($Message) }
    else { Write-Host $Message }
    if ($logPath) {
        try {
            [IO.File]::AppendAllText($logPath, ('{0:o} [launcher] {1}{2}' -f [DateTimeOffset]::Now, $Message, [Environment]::NewLine))
        } catch {
            [Console]::Error.WriteLine('无法写入浮光启动日志。')
        }
    }
}

function Get-CodexMainProcess {
    Get-CimInstance -ClassName Win32_Process -Filter "Name = 'ChatGPT.exe' AND SessionId = $sessionId" | Where-Object {
        $_.ExecutablePath -ieq $executable -and $_.CommandLine -notmatch '(?:^|\s)--type(?:=|\s|$)'
    }
}

function Wait-CodexExit {
    $timer = [Diagnostics.Stopwatch]::StartNew()
    $wasClear = $false
    $waiting = $false
    do {
        $live = @(Get-CodexMainProcess)
        if ($live.Count -eq 0) {
            if ($wasClear) { return $true }
            $wasClear = $true
        } else {
            $wasClear = $false
            if (-not $waiting) {
                $processIds = $live.ProcessId -join ', '
                Write-LaunchStatus "正在等待 Codex 退出（PID $processIds，最多 $WaitSeconds 秒）。"
                Write-Host '请保存当前工作，从 Codex 菜单正常退出。保持此窗口打开，浮光会自动重新打开 Codex。'
                $waiting = $true
            }
        }
        Start-Sleep -Milliseconds 450
    } while ($timer.Elapsed.TotalSeconds -lt $WaitSeconds)
    return $false
}

$created = $false
$mutex = $null
try {
    if (-not $Smoke) {
        $mutex = [Threading.Mutex]::new($true, 'Local\TideglassNativePrism', [ref]$created)
        if (-not $created) { throw '浮光启动器已在运行。请查看原来的启动器窗口。' }
        $logDirectory = Join-Path $env:LOCALAPPDATA 'Tideglass'
        try {
            [void][IO.Directory]::CreateDirectory($logDirectory)
            $logPath = Join-Path $logDirectory 'native-launch.log'
        } catch {
            [Console]::Error.WriteLine('无法创建浮光启动日志目录。')
        }
        Write-LaunchStatus '浮光启动器已运行。'
    }

    $package = Get-AppxPackage -Name OpenAI.Codex | Where-Object { $_.Architecture -eq 'X64' } | Select-Object -First 1
    if (-not $package -or $package.PackageFullName -ne 'OpenAI.Codex_26.1120.5083.0_x64__2p2nqsd0c76g0') {
        throw '此试用版支持 Microsoft Store 的 Windows x64 Codex 26.1120.5083.0。'
    }
    $executable = Join-Path $package.InstallLocation 'app\ChatGPT.exe'
    if (-not (Test-Path -LiteralPath $executable -PathType Leaf)) { throw '找不到原生 Codex 可执行文件。' }
    $node = Join-Path $package.InstallLocation 'app\resources\cua_node\bin\node.exe'
    if (-not (Test-Path -LiteralPath $node -PathType Leaf)) {
        $node = (Get-Command node.exe -ErrorAction SilentlyContinue).Source
    }
    if (-not $node) { throw '找不到 Codex 自带的 Node 运行时。请修复 Codex 安装或安装 Node.js。' }
    $runner = Join-Path $PSScriptRoot 'launch.cjs'
    if ($Smoke) {
        & $node $runner $executable --smoke
        exit $LASTEXITCODE
    }

    $sessionId = [Diagnostics.Process]::GetCurrentProcess().SessionId
    if (-not (Wait-CodexExit)) {
        Write-LaunchStatus '等待超时。请在 Codex 退出后重新打开浮光启动器。' -Failure
        exit 2
    }
    Write-LaunchStatus '正在由浮光启动 Codex。'
    & $node $runner $executable $logPath
    $result = $LASTEXITCODE
    if ($result -eq 0) { Write-LaunchStatus 'Codex 已退出。' }
    else { Write-LaunchStatus "浮光运行结束，退出码 $result。" -Failure }
    exit $result
} catch {
    Write-LaunchStatus $_.Exception.Message -Failure
    exit 1
} finally {
    if ($created) { $mutex.ReleaseMutex() }
    if ($mutex) { $mutex.Dispose() }
}
