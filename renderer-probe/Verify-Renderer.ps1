$ErrorActionPreference = 'Stop'
$package = Get-AppxPackage -Name OpenAI.Codex
if (-not $package) { throw 'Microsoft Store Codex was not found.' }
$executable = Join-Path $package.InstallLocation 'app\ChatGPT.exe'
if (-not (Test-Path -LiteralPath $executable -PathType Leaf)) { throw 'The Codex executable was not found.' }
$node = Get-Command node.exe -ErrorAction Stop
Write-Output ('Codex package version: ' + $package.Version)
& $node.Source (Join-Path $PSScriptRoot 'verify-renderer.cjs') $executable
if ($LASTEXITCODE -ne 0) { throw "Renderer verification failed ($LASTEXITCODE)." }
