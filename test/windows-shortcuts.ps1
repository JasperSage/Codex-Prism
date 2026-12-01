$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '..\native\WindowsShortcuts.ps1')

$folder = Join-Path ([IO.Path]::GetTempPath()) ('prism-shortcuts-' + [Guid]::NewGuid().ToString('N'))
[void][IO.Directory]::CreateDirectory($folder)
$path = Join-Path $folder 'Codex.lnk'
$backup = Join-Path $folder 'original.lnk'
$desktop = Join-Path $folder 'ChatGPT.lnk'
$desktopBackup = Join-Path $folder 'desktop-original.lnk'
$original = Join-Path $env:SystemRoot 'System32\cmd.exe'
$launcher = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
$shell = New-Object -ComObject WScript.Shell

try {
    $link = $shell.CreateShortcut($path)
    $link.TargetPath = $original
    $link.Description = 'Codex fixture'
    $link.Save()
    $originalHash = (Get-FileHash -LiteralPath $path).Hash
    [IO.File]::Copy($path, $backup)
    $link.TargetPath = $launcher
    $link.Save()
    if (!(Test-PrismShortcutTarget $shell $path $launcher)) { throw 'Could not create the old redirected shortcut fixture.' }
    Restore-PrismCodexShortcut $shell $path $backup $launcher
    if ((Get-FileHash -LiteralPath $path).Hash -ne $originalHash) { throw 'The original shortcut was not restored.' }
    Restore-PrismCodexShortcut $shell $path $backup $launcher
    if ((Get-FileHash -LiteralPath $path).Hash -ne $originalHash) { throw 'A second restore changed the original shortcut.' }

    Set-PrismChatGPTShortcut -Shell $shell -Path $desktop -Backup $desktopBackup -Codex $original -Launcher $launcher -Create -Template $path
    if (!(Test-PrismChatGPTShortcut $shell $desktop $launcher) -or (Get-FileHash -LiteralPath $desktopBackup).Hash -ne $originalHash) {
        throw 'The new ChatGPT desktop shortcut or its original target was not saved.'
    }
    Restore-PrismCodexShortcut $shell $desktop $desktopBackup $launcher
    if (!(Test-PrismShortcutTarget $shell $desktop $original)) { throw 'The desktop shortcut could not be returned to the original app.' }

    Set-PrismChatGPTShortcut -Shell $shell -Path $path -Backup $backup -Codex $original -Launcher $launcher
    if (!(Test-PrismChatGPTShortcut $shell $path $launcher) -or (Get-FileHash -LiteralPath $backup).Hash -ne $originalHash) {
        throw 'The explicitly linked shortcut or its original target was not saved.'
    }
    Set-PrismChatGPTShortcut -Shell $shell -Path $path -Backup $backup -Codex $original -Launcher $launcher
    if ((Get-FileHash -LiteralPath $backup).Hash -ne $originalHash) { throw 'Reapplying the explicit choice changed the original backup.' }

    $link = $shell.CreateShortcut($path)
    $link.TargetPath = $launcher
    $link.Arguments = '-CustomArguments'
    $link.Save()
    $updated = (Get-FileHash -LiteralPath $path).Hash
    Restore-PrismCodexShortcut $shell $path $backup $launcher
    if ((Get-FileHash -LiteralPath $path).Hash -ne $updated) { throw 'The shortcut was changed after the user edited it.' }
    Write-Host 'Verified the opt-in ChatGPT shortcuts, rollback targets, and preservation of custom launch arguments.'
} finally {
    [IO.File]::Delete($path)
    [IO.File]::Delete($backup)
    [IO.File]::Delete($desktop)
    [IO.File]::Delete($desktopBackup)
    [IO.Directory]::Delete($folder)
}
