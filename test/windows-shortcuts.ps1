$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '..\native\WindowsShortcuts.ps1')

$folder = Join-Path ([IO.Path]::GetTempPath()) ('prism-shortcuts-' + [Guid]::NewGuid().ToString('N'))
[void][IO.Directory]::CreateDirectory($folder)
$path = Join-Path $folder 'Codex.lnk'
$backup = Join-Path $folder 'original.lnk'
$original = Join-Path $env:SystemRoot 'System32\cmd.exe'
$launcher = Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
$shell = New-Object -ComObject WScript.Shell

try {
    $link = $shell.CreateShortcut($path)
    $link.TargetPath = $original
    $link.Description = 'Codex fixture'
    $link.Arguments = '/c echo fixture'
    $link.Save()
    $customHash = (Get-FileHash -LiteralPath $path).Hash
    if ((Set-PrismCodexShortcut $shell $path $backup $original $launcher) -or
        (Test-Path -LiteralPath $backup) -or (Get-FileHash -LiteralPath $path).Hash -ne $customHash) {
        throw 'A shortcut with its own launch arguments was modified.'
    }

    $link.Arguments = ''
    $link.Save()
    $originalHash = (Get-FileHash -LiteralPath $path).Hash
    if (!(Set-PrismCodexShortcut $shell $path $backup $original $launcher)) { throw 'Could not link the Codex shortcut.' }
    if (!(Test-PrismShortcutTarget $shell $path $launcher) -or (Get-FileHash -LiteralPath $backup).Hash -ne $originalHash) {
        throw 'The redirected shortcut or its backup is incorrect.'
    }
    if ((Set-PrismCodexShortcut $shell $path $backup $original $launcher) -or
        (Get-FileHash -LiteralPath $backup).Hash -ne $originalHash) {
        throw 'Reapplying the shortcut changed the original backup.'
    }
    Restore-PrismCodexShortcut $shell $path $backup $launcher
    if ((Get-FileHash -LiteralPath $path).Hash -ne $originalHash) { throw 'The original shortcut was not restored.' }

    if (!(Set-PrismCodexShortcut $shell $path $backup $original $launcher)) { throw 'Could not relink the shortcut.' }
    $link = $shell.CreateShortcut($path)
    $link.Arguments = '-CustomArguments'
    $link.Save()
    $updated = (Get-FileHash -LiteralPath $path).Hash
    Restore-PrismCodexShortcut $shell $path $backup $launcher
    if ((Get-FileHash -LiteralPath $path).Hash -ne $updated) { throw 'The shortcut was changed after the user edited it.' }
    Write-Host 'Verified shortcut linking, idempotency, exact restoration, and custom launch arguments.'
} finally {
    [IO.File]::Delete($path)
    [IO.File]::Delete($backup)
    [IO.Directory]::Delete($folder)
}
