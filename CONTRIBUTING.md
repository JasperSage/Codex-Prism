# Contributing to Codex Prism

English · [简体中文](docs/CONTRIBUTING.zh-CN.md) · [繁體中文](docs/CONTRIBUTING.zh-TW.md) · [日本語](docs/CONTRIBUTING.ja.md) · [한국어](docs/CONTRIBUTING.ko.md)

Windows x64 and the macOS Universal preview share `main`. Start a feature branch from `main` and target it when opening a pull request. When suggesting a community idea, describe the task it helps with and link an example if possible. [Issues](https://github.com/JasperSage/Codex-Prism/issues) · [Design research](docs/DESIGN-RESEARCH.md)

## Run the project

- On Windows, `Start-Native-Prism.cmd` starts Prism with a console log. `Install-Codex-Prism.cmd` installs the desktop and Start menu launchers for the current user. The Windows entry points use `native/DesktopLauncher.cs` and `native/Install-Native.ps1`.
- On macOS, build the Universal app with `node scripts/build-macos.cjs`. The Finder launcher is in `native/macos/Launcher.swift`. [macOS checks](#macos)
- For shared UI changes, start in `native/renderer.cjs`, `native/companion.html`, `native/companion.css`, and `native/optics.cjs`. Both platforms use the same usage reader, dictionaries, and optional activity hook. [Shared source](native) · [Activity hook](plugins/tideglass-activity)
- Development checks use Node.js 18 or later. Native checks require a [compatible Codex build](native/compatibility.json).

## Verify your changes

Run the relevant checks from the repository root.

```powershell
node --test
.\native\Start-Native.ps1 -Smoke
node renderer-probe/preview.cjs "C:\Program Files\Google\Chrome\Application\chrome.exe"
```

The native smoke test uses a disposable Codex profile to check mounting, scene file transfer, language signals, reload, and removal. Run the same PowerShell script with `-SmokeLocale ja` to verify that Codex starts with Japanese configured. The Chromium fixture checks file import, export content, stale data after thread switches, turn comparison, question links, and layout with sample data. The Intel macOS fixture captures the download payload before the headless Chrome save step. The signed-host test exercises the on-disk download. Run first install, update, and uninstall checks for changes to the installer.

**Verify Prism** runs on pull requests and pushes to `main` or `macos-universal-preview`. On a Windows runner it builds the ZIP, installs it, updates it, and uninstalls it while checking the launcher and shortcuts. On Apple Silicon and Intel runners it tests the Chromium fixture, Universal DMG, bundled runtime, per-user install, and update. Both platforms test that an incorrect checksum prevents installation. Successful push runs on `main` attach preview installers with checksums. Native Codex acceptance is tracked separately for each Mac host build. [Preview artifacts](docs/USER-GUIDE.md#preview-builds-on-github)

## macOS

With Xcode and Node.js installed, build and test from the repository root.

```sh
node --test
node renderer-probe/preview.cjs "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --macos
node scripts/build-macos.cjs
"dist/Codex Prism.app/Contents/MacOS/Codex Prism" --probe
"dist/Codex Prism.app/Contents/MacOS/Codex Prism" --smoke-shell
"dist/Codex Prism.app/Contents/MacOS/Codex Prism" --smoke ja
```

The build produces an ad-hoc-signed Universal app and DMG in `dist`. Set `PRISM_NODE_CACHE` to reuse the two downloaded Node archives. The build checks both archive hashes and both architectures. The bundled runtime uses Node's interpreter for the launcher and the optional task hook.

`--probe` checks the inherited pipe and top-level Codex page with a disposable profile. `--smoke-shell` adds scene file transfer and locale checks with the signed-out window. `--smoke` also requires a real composer. When prompted, sign in to the disposable instance and open a local Codex thread. All three checks accept `--codex-app "/path/to/ChatGPT.app"` to test another official build. Collect the build and OS version for each result.

Repository maintainers can run **Verify Prism** with **Verify scene file transfer in signed macOS Codex** enabled. The runner checks the version, build, and OpenAI signature of its pinned host before running `--smoke-shell`. [Verification runs](https://github.com/JasperSage/Codex-Prism/actions/workflows/verify.yml)

### Native acceptance before release

- On real Apple Silicon and Intel Macs, record the Codex bundle version, native smoke result, and system version. Validate macOS 14 and the current supported OS for each architecture. The Chromium fixtures and Rosetta runtime checks cover separate parts of the release.
- Exercise a fresh install, existing Codex instance and cancellation, local usage opt-in and thread switches, deep links, language changes, fullscreen, split and narrow windows, moving between displays, Finder upgrades, and uninstall.
- Quit Prism with a Codex window open. Check that the overlay is gone, a reload keeps it gone, and Codex can continue the thread. The detached bridge keeps the inherited pipe alive until Codex quits.
- On a 60 Hz display, compare the same 30-second input, scroll, and drag scenario with **Gentle** and **Pause skin**. The share of frame intervals longer than 25 ms may rise by at most five percentage points. After settling, confirm the optical field frame counter stays constant for ten seconds in an idle or background window. Verify Reduce Motion while effects are running.
- Mark only native-verified builds as `verified` in the compatibility manifest. Do this for both architectures before tagging the Universal release. Verify Windows native startup and update on the supported Store builds.

### Signing and distribution

For a local release build, set `PRISM_MAC_SIGN_IDENTITY` to the Developer ID Application identity and `PRISM_MAC_NOTARY_PROFILE` to an existing notarytool profile. Then run `node scripts/build-macos.cjs --release --version <version>`. Try the signed, stapled DMG from Finder in a clean environment.

A stable tag such as `v0.5.0` verifies and publishes the Windows ZIP. A beta tag such as `v0.5.0-beta.1` verifies both platforms and publishes the Windows ZIP and ad-hoc-signed Universal DMG as a GitHub prerelease. Each release includes `SHA256SUMS.txt` and the notes in `docs/releases/<tag>.md`, if present. After publishing, the workflow updates the platform's JSON on the `release-index` branch with the verified asset's version, size, and SHA-256. The Windows updater follows `windows.json`, while the macOS preview follows `macos-preview.json`.

To add a notarized Universal DMG to stable releases, complete the native acceptance checks and set the repository variable `PRISM_MAC_RELEASE_ENABLED` to `true`. Configure the base64 PKCS#12 certificate, certificate password, and App Store Connect key as `PRISM_MAC_CERTIFICATE`, `PRISM_MAC_CERTIFICATE_PASSWORD`, and `PRISM_NOTARY_API_KEY` secrets. Set the identity, key ID, and issuer as `PRISM_MAC_SIGN_IDENTITY`, `PRISM_NOTARY_KEY_ID`, and `PRISM_NOTARY_ISSUER` variables. Stable releases then require successful verification and signing on both platforms.

## Translate and capture

- Edit the dictionaries in [native/locales/](native/locales). Keep the same keys and named placeholders as `en.json`. Test changes after switching Codex's display language and at a narrow window width.
- To add a language, register its dictionary in `native/i18n.cjs` and include it in `native/Install-Native.ps1`. Add a language case to the tests and a link to its translated docs.
- Pass `docs/images` as the final argument to the preview command to regenerate the public screenshots. The demo thread and Prism UI in those images use English.

For a pull request, explain the user-facing change and list the checks you ran. Include the OS, architecture, and Codex versions for compatibility reports. Review screenshots and logs for private details before attaching them. Contributions are distributed under the [MIT License](LICENSE).
