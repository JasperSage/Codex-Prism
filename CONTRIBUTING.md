# Contributing to Codex Prism

English · [简体中文](docs/CONTRIBUTING.zh-CN.md) · [繁體中文](docs/CONTRIBUTING.zh-TW.md) · [日本語](docs/CONTRIBUTING.ja.md) · [한국어](docs/CONTRIBUTING.ko.md)

Open an [issue](https://github.com/JasperSage/Codex-Prism/issues) to report a problem or discuss a substantial change. Fork the repository and use a branch named after the change for a pull request.

## Run the project

- `Start-Native-Prism.cmd` starts Prism and prints the startup log.
- `Install-Codex-Prism.cmd` installs the desktop and Start menu launchers for the current user.
- [native/](native) contains the overlay, launcher, and usage reader. The optional task hook lives in [plugins/tideglass-activity/](plugins/tideglass-activity).
- Development checks use Node.js 18 or later. Native checks also require Windows x64 and a [supported Codex build](native/compatibility.json).

## Verify your changes

Run the relevant checks from the repository root.

```powershell
node --test test
.\native\Start-Native.ps1 -Smoke
node renderer-probe/preview.cjs "C:\Program Files\Google\Chrome\Application\chrome.exe"
```

The native smoke test uses a disposable Codex profile to check mounting, supported language signals, reload, and removal. Run the same PowerShell script with `-SmokeLocale ja` to verify that Codex starts with Japanese configured. The Chromium fixture checks interaction and layout with sample data. Run first install, update, and uninstall checks for changes to the installer.

## Translate and capture

- Edit the dictionaries in [native/locales/](native/locales). Keep the same keys and named placeholders as `en.json`. Test changes after switching Codex's display language and at a narrow window width.
- To add a language, register its dictionary in `native/i18n.cjs` and include it in `native/Install-Native.ps1`. Add a language case to the tests and a link to its translated docs.
- Pass `docs/images` as the final argument to the preview command to regenerate the public screenshots. The demo thread and Prism UI in those images use English.

For a pull request, explain the user-facing change and list the checks you ran. Include the Windows and Codex versions for compatibility reports. Review screenshots and logs for private details before attaching them. Contributions are distributed under the [MIT License](LICENSE).
