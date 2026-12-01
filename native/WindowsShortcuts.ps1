function Test-PrismShortcutTarget($Shell, [string]$Path, [string]$Target, [string]$Arguments = '') {
    $item = Get-Item -LiteralPath $Path -Force -ErrorAction SilentlyContinue
    if (!$item -or $item.PSIsContainer -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) { return $false }
    $link = $Shell.CreateShortcut($Path)
    return $link.TargetPath -ieq $Target -and [string]$link.Arguments -eq $Arguments
}

function Set-PrismCodexShortcut($Shell, [string]$Path, [string]$Backup, [string]$Codex, [string]$Launcher) {
    if (!(Test-PrismShortcutTarget $Shell $Path $Codex)) { return $false }
    $previous = Get-Item -LiteralPath $Backup -Force -ErrorAction SilentlyContinue
    if ($previous -and ($previous.PSIsContainer -or ($previous.Attributes -band [IO.FileAttributes]::ReparsePoint))) {
        throw "Invalid shortcut backup path: $Backup"
    }
    [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($Backup))
    $temporary = Join-Path ([IO.Path]::GetDirectoryName($Path)) ('.CodexPrism-' + [Guid]::NewGuid().ToString('N') + '.lnk')
    try {
        [IO.File]::Copy($Path, $temporary)
        $link = $Shell.CreateShortcut($temporary)
        $link.TargetPath = $Launcher
        $link.WorkingDirectory = [IO.Path]::GetDirectoryName($Launcher)
        if ($link.IconLocation -match '^,\d+$') { $link.IconLocation = "$Codex,0" }
        $link.Save()
        if (!(Test-PrismShortcutTarget $Shell $Path $Codex)) { return $false }
        [IO.File]::Copy($Path, $Backup, $true)
        [IO.File]::Replace($temporary, $Path, [NullString]::Value)
        return $true
    } finally {
        [IO.File]::Delete($temporary)
    }
}

function Restore-PrismCodexShortcut($Shell, [string]$Path, [string]$Backup, [string]$Launcher) {
    $original = Get-Item -LiteralPath $Backup -Force -ErrorAction SilentlyContinue
    if (!$original -or $original.PSIsContainer -or ($original.Attributes -band [IO.FileAttributes]::ReparsePoint)) { return }
    if (!(Test-PrismShortcutTarget $Shell $Path $Launcher)) { return }
    $temporary = Join-Path ([IO.Path]::GetDirectoryName($Path)) ('.CodexPrism-' + [Guid]::NewGuid().ToString('N') + '.lnk')
    try {
        [IO.File]::Copy($Backup, $temporary)
        if (Test-PrismShortcutTarget $Shell $Path $Launcher) {
            [IO.File]::Replace($temporary, $Path, [NullString]::Value)
        }
    } finally {
        [IO.File]::Delete($temporary)
    }
}
