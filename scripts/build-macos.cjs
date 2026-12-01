"use strict";

const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const crypto = require("node:crypto");
const { execFileSync } = require("node:child_process");
const { macOS } = require("../native/compatibility.json");

const root = path.resolve(__dirname, "..");
const runtimeVersion = "24.22.3";
const runtimeDigests = {
  arm64: "ff6e17d4874b76d272212b908cc020d6e815fba5a6c7eaaa06add725840307fd",
  x64: "977614af0504c81045e7fd85596dbca0e5f951b96681516dadafedcca8c447f7",
};
const sharedFiles = [
  "LICENSE", "native/companion.css", "native/companion.html", "native/compatibility.json",
  "native/devtools.cjs", "native/i18n.cjs", "native/launch.cjs", "native/locales",
  "native/install-macos.sh",
  "native/optics.cjs", "native/renderer.cjs", "native/scene-recipes.cjs", "native/skin.css", "native/usage.cjs", "native/usage-view.cjs",
  ".agents/plugins/marketplace.json", "plugins/tideglass-activity",
];
const iconFile = "AppIcon.icns";

function run(command, args) {
  execFileSync(command, args, { stdio: "inherit" });
}

function runtimeArchive(arch, scratch) {
  const folder = `node-v${runtimeVersion}-darwin-${arch}`;
  const name = folder + ".tar.gz";
  const cache = process.env.PRISM_NODE_CACHE;
  const archive = path.resolve(cache || scratch, name);
  if (!fs.existsSync(archive)) {
    fs.mkdirSync(path.dirname(archive), { recursive: true });
    const pending = archive + "." + process.pid + ".download";
    try {
      run("/usr/bin/curl", ["--fail", "--silent", "--show-error", "--location", "--retry", "2", "--max-time", "150",
        "--output", pending, `https://nodejs.org/dist/v${runtimeVersion}/${name}`]);
      checkDigest(pending, arch);
      fs.renameSync(pending, archive);
    } finally {
      fs.rmSync(pending, { force: true });
    }
  }
  checkDigest(archive, arch);
  run("/usr/bin/tar", ["-xzf", archive, "-C", scratch, folder + "/bin/node", folder + "/LICENSE"]);
  return path.join(scratch, folder);
}

function checkDigest(file, arch) {
  const actual = crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
  if (actual !== runtimeDigests[arch]) throw new Error(`Unexpected Node archive checksum for darwin-${arch}.`);
}

function appInfo(version, release) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleIdentifier</key><string>io.github.jaspersage.codex-prism</string>
  <key>CFBundleExecutable</key><string>Codex Prism</string>
  <key>CFBundleName</key><string>Codex Prism</string>
  <key>CFBundleDisplayName</key><string>Codex Prism</string>
  <key>CFBundleIconFile</key><string>${iconFile}</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>${version.split("-")[0]}</string>
  <key>CFBundleVersion</key><string>${version.split("-")[0]}</string>
  <key>LSMinimumSystemVersion</key><string>${macOS.minimumSystemVersion}</string>
  <key>NSHighResolutionCapable</key><true/>
  <key>PrismPreview</key><${release ? "false" : "true"}/>
</dict></plist>
`;
}

function build({ output, version, release }) {
  if (process.platform !== "darwin") throw new Error("The macOS build requires macOS and Xcode.");
  const identity = release ? process.env.PRISM_MAC_SIGN_IDENTITY : "-";
  const notarizationProfile = process.env.PRISM_MAC_NOTARY_PROFILE;
  if (release && !Object.keys(runtimeDigests).every((arch) => macOS.builds[arch]?.some((entry) => entry.verified))) {
    throw new Error("Record a verified native Codex build for arm64 and x64 before building a release.");
  }
  if (release && (!identity?.startsWith("Developer ID Application: ") || !notarizationProfile)) {
    throw new Error("A Developer ID Application identity and a notarytool profile are required for a release.");
  }

  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "codex-prism-build-"));
  try {
    const volume = path.join(scratch, "volume");
    const app = path.join(volume, "Codex Prism.app");
    const contents = path.join(app, "Contents");
    const executables = path.join(contents, "MacOS");
    const resources = path.join(contents, "Resources");
    fs.mkdirSync(executables, { recursive: true });
    fs.mkdirSync(resources);
    for (const name of sharedFiles) {
      fs.cpSync(path.join(root, name), path.join(resources, name), { recursive: true });
    }
    const channel = release ? "stable" : version === "0.0.0" ? "development" : "preview";
    fs.writeFileSync(path.join(resources, "native/release.json"), JSON.stringify({ version, channel }) + "\n");
    fs.copyFileSync(path.join(root, "native/macos", iconFile), path.join(resources, iconFile));
    const hookConfig = path.join(resources, "plugins/tideglass-activity/hooks/hooks.json");
    const config = JSON.parse(fs.readFileSync(hookConfig, "utf8"));
    // The host receives this absolute path from Prism, including launches from Finder.
    const hookCommand = 'if [ -x "${CODEX_PRISM_NODE:-}" ]; then exec "$CODEX_PRISM_NODE" --jitless "${PLUGIN_ROOT}/hooks/report.cjs"; fi';
    for (const event of Object.values(config.hooks)) {
      for (const matcher of event) {
        for (const hook of matcher.hooks) hook.command = hookCommand;
      }
    }
    fs.writeFileSync(hookConfig, JSON.stringify(config, null, 2) + "\n");
    fs.writeFileSync(path.join(contents, "Info.plist"), appInfo(version, release));
    fs.symlinkSync("/Applications", path.join(volume, "Applications"));

    const launcher = path.join(executables, "Codex Prism");
    const slices = ["arm64", "x86_64"].map((arch) => {
      const binary = path.join(scratch, "launcher-" + arch);
      run("xcrun", ["swiftc", "-swift-version", "5", "-parse-as-library", "-O",
        "-target", `${arch}-apple-macos${macOS.minimumSystemVersion}`,
        path.join(root, "native/macos/Launcher.swift"), "-o", binary]);
      return binary;
    });
    run("xcrun", ["lipo", "-create", ...slices, "-output", launcher]);

    const runtimeFolders = Object.keys(runtimeDigests).map((arch) => runtimeArchive(arch, scratch));
    const node = path.join(executables, "node");
    run("xcrun", ["lipo", "-create", ...runtimeFolders.map((folder) => path.join(folder, "bin/node")), "-output", node]);
    fs.copyFileSync(path.join(runtimeFolders[0], "LICENSE"), path.join(resources, "Node-LICENSE"));
    for (const binary of [launcher, node]) {
      fs.chmodSync(binary, 0o755);
      run("xcrun", ["lipo", binary, "-verify_arch", "arm64", "x86_64"]);
    }

    const sign = ["--force", "--options", "runtime", "--sign", identity, release ? "--timestamp" : "--timestamp=none"];
    run("/usr/bin/codesign", [...sign, node]);
    run("/usr/bin/codesign", [...sign, app]);
    run("/usr/bin/codesign", ["--verify", "--strict", "--deep", app]);

    const stagedDmg = path.join(scratch, "Codex Prism.dmg");
    run("/usr/bin/hdiutil", ["create", "-volname", "Codex Prism", "-srcfolder", volume, "-format", "UDZO", stagedDmg]);
    if (release) {
      run("/usr/bin/codesign", ["--sign", identity, "--timestamp", stagedDmg]);
      const keychain = process.env.PRISM_MAC_NOTARY_KEYCHAIN;
      run("xcrun", ["notarytool", "submit", stagedDmg, "--keychain-profile", notarizationProfile,
        ...(keychain ? ["--keychain", keychain] : []), "--wait"]);
      run("xcrun", ["stapler", "staple", stagedDmg]);
      run("xcrun", ["stapler", "validate", stagedDmg]);
    }

    fs.mkdirSync(output, { recursive: true });
    const outputApp = path.join(output, "Codex Prism.app");
    const outputDmg = path.join(output, `Codex-Prism-macOS-universal${release ? "" : "-preview"}.dmg`);
    fs.rmSync(outputApp, { recursive: true, force: true });
    run("/usr/bin/ditto", [app, outputApp]);
    fs.copyFileSync(stagedDmg, outputDmg);
    console.log(`Built ${outputDmg}`);
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }
}

try {
  const options = { output: path.join(root, "dist"), version: "0.0.0", release: false };
  const args = process.argv.slice(2);
  while (args.length) {
    const arg = args.shift();
    if (arg === "--release") options.release = true;
    else if (arg === "--version" && args.length) options.version = args.shift().replace(/^v/, "");
    else if (arg === "--out" && args.length) options.output = path.resolve(args.shift());
    else throw new Error("Use --out DIRECTORY, --version VERSION or --release.");
  }
  const base = "(?:0|[1-9][0-9]{0,5})";
  const format = new RegExp(`^${base}\\.${base}\\.${base}${options.release ? "" : "-beta\\.[1-9][0-9]{0,5}"}$`);
  if ((!format.test(options.version) && (options.release || options.version !== "0.0.0")) ||
      (options.release && options.version === "0.0.0")) {
    throw new Error("Enter a version like 0.4.0-beta.1.");
  }
  build(options);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
