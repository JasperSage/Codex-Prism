function Test-PrismShortcutTarget($Shell, [string]$Path, [string]$Target, [string]$Arguments = '') {
    $item = Get-Item -LiteralPath $Path -Force -ErrorAction SilentlyContinue
    if (!$item -or $item.PSIsContainer -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) { return $false }
    $link = $Shell.CreateShortcut($Path)
    return $link.TargetPath -ieq $Target -and [string]$link.Arguments -eq $Arguments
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
