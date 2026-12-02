# Install Codex Prism with an agent

Use a local agent with terminal access on the Windows PC or Mac that runs Codex. First install a supported official Codex build. [Compatibility](../native/compatibility.json)

Copy this prompt into your agent.

> Install or update Codex Prism on this computer. Follow `docs/INSTALL-WITH-AN-AGENT.md` in `JasperSage/Codex-Prism`. Use Windows stable or the macOS Apple Silicon preview. Use the separate Codex Prism shortcut. If you need to close Codex or approve the macOS app, stop and tell me what to click. Report the installed version and the launch shortcut.

## Windows x64

In an existing checkout, use `native/Install-Release.ps1`. Otherwise, download the script from the verified release tag and review it before running it. The script uses the release index to find the stable ZIP, checks its SHA-256, and installs for the current user.

```powershell
$setupDir = Join-Path ([IO.Path]::GetTempPath()) ('CodexPrism-Setup-' + [guid]::NewGuid().ToString('N'))
[void][IO.Directory]::CreateDirectory($setupDir)
$setup = Join-Path $setupDir 'Install-Release.ps1'
Invoke-WebRequest -UseBasicParsing 'https://raw.githubusercontent.com/JasperSage/Codex-Prism/v0.5.2/native/Install-Release.ps1' -OutFile $setup
Get-Content -LiteralPath $setup
```

```powershell
powershell.exe -NoProfile -NonInteractive -File $setup -Install
```

For a first install, add `-ChatGPTShortcut` only when the user chooses the optional **ChatGPT** desktop entry. If a running instance blocks the upgrade, ask the user to quit Codex from its menu and then rerun the command. After installation, open **Codex Prism** from the desktop or Start menu. Use **Update Codex Prism** from Start for subsequent updates, or run `%LOCALAPPDATA%\CodexPrism\native\Install-Release.ps1` through PowerShell.

## macOS Apple Silicon

In an existing checkout, use `native/install-macos.sh`. Otherwise, download and review it in Terminal. The script verifies the preview DMG, copies Prism to `~/Applications` for a new per-user install, or updates the existing app in Applications. Release installation uses the system tools on macOS.

```sh
setup_dir="$(mktemp -d "${TMPDIR:-/tmp}/codex-prism-setup.XXXXXX")"
curl --proto '=https' -fsS 'https://raw.githubusercontent.com/JasperSage/Codex-Prism/v0.5.0-beta.2/native/install-macos.sh' -o "$setup_dir/install-macos.sh"
cat "$setup_dir/install-macos.sh"
```

```sh
bash "$setup_dir/install-macos.sh"
```

Open **Codex Prism** from the reported Applications folder and keep it in the Dock. For a later update, use **Check for Updates** from the Prism Dock menu or quit Prism and rerun the script with `--update`. If Gatekeeper requires approval for the preview, let the user handle the prompt. If needed, use the local build instructions. [macOS preview installation](USER-GUIDE.md#macos-preview) · [Apple's approval instructions](https://support.apple.com/en-us/102445)

## Confirm the install

Report the version printed by the installer and where Prism will open. On Windows, verify the **Codex Prism** and **Update Codex Prism** shortcuts exist. On macOS, check that the installed path ends in `Applications/Codex Prism.app`. Ask the user to open that entry and look for Ray in a Codex workspace when they are ready.
