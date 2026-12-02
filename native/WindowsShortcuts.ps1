$prismChatGPTDescription = 'Open ChatGPT with Codex Prism'

function Test-PrismShortcutTarget($Shell, [string]$Path, [string]$Target, [string]$Arguments = '') {
    $item = Get-Item -LiteralPath $Path -Force -ErrorAction SilentlyContinue
    if (!$item -or $item.PSIsContainer -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint)) { return $false }
    $link = $Shell.CreateShortcut($Path)
    return $link.TargetPath -ieq $Target -and [string]$link.Arguments -eq $Arguments
}

function Test-PrismChatGPTShortcut($Shell, [string]$Path, [string]$Launcher) {
    return (Test-PrismShortcutTarget $Shell $Path $Launcher) -and
        $Shell.CreateShortcut($Path).Description -ceq $prismChatGPTDescription
}

function Set-PrismChatGPTShortcut {
    param($Shell, [string]$Path, [string]$Backup, [string]$Codex, [string]$Launcher, [switch]$Create, [string]$Template)

    if (Test-PrismChatGPTShortcut $Shell $Path $Launcher) { return }
    $existing = Test-Path -LiteralPath $Path
    if ($existing -and !(Test-PrismShortcutTarget $Shell $Path $Codex)) {
        throw "Another application is using this shortcut. $Path"
    }
    if (!$existing -and !$Create) { return }
    $saved = Get-Item -LiteralPath $Backup -Force -ErrorAction SilentlyContinue
    if ($saved -and ($saved.PSIsContainer -or ($saved.Attributes -band [IO.FileAttributes]::ReparsePoint))) {
        throw "Invalid shortcut backup path: $Backup"
    }
    [void][IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($Backup))
    $temporary = Join-Path ([IO.Path]::GetDirectoryName($Path)) ('.CodexPrism-' + [Guid]::NewGuid().ToString('N') + '.lnk')
    try {
        if ($existing) { [IO.File]::Copy($Path, $temporary) }
        elseif ($Template -and (Test-PrismShortcutTarget $Shell $Template $Codex)) { [IO.File]::Copy($Template, $temporary) }
        $link = $Shell.CreateShortcut($temporary)
        if (![IO.File]::Exists($temporary)) {
            $link.TargetPath = $Codex
            $link.WorkingDirectory = [IO.Path]::GetDirectoryName($Codex)
            $link.Description = 'ChatGPT'
            $link.Save()
        }
        $originalContents = [Convert]::ToBase64String([IO.File]::ReadAllBytes($temporary))
        [IO.File]::Copy($temporary, $Backup, $true)
        $link.TargetPath = $Launcher
        $link.WorkingDirectory = [IO.Path]::GetDirectoryName($Launcher)
        $link.Description = $prismChatGPTDescription
        if ($link.IconLocation -match '^,\d+$') { $link.IconLocation = "$Codex,0" }
        $link.Save()
        if ($existing) {
            if (!(Test-PrismShortcutTarget $Shell $Path $Codex) -or
                [Convert]::ToBase64String([IO.File]::ReadAllBytes($Path)) -cne $originalContents) {
                throw "ChatGPT shortcut changed during setup. $Path"
            }
            [IO.File]::Replace($temporary, $Path, [NullString]::Value)
        } else {
            [IO.File]::Move($temporary, $Path)
        }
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
