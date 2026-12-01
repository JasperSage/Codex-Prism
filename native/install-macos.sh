#!/bin/bash
set -euo pipefail
export LC_ALL=C

repository=JasperSage/Codex-Prism
bundle_id=io.github.jaspersage.codex-prism
app_name='Codex Prism.app'
user_app="$HOME/Applications/$app_name"
system_app="/Applications/$app_name"
mode=install
owner_pid=''
dmg=''
channel=preview

fail() { printf '%s\n' "$*" >&2; exit 1; }
read_key() { /usr/bin/plutil -extract "$2" raw -o - "$1"; }

version_key() {
    local pattern='^(0|[1-9][0-9]{0,5})\.(0|[1-9][0-9]{0,5})\.(0|[1-9][0-9]{0,5})(-beta\.([1-9][0-9]{0,5}))?$'
    [[ "$1" =~ $pattern ]] || return 1
    printf '%06d%06d%06d%07d' "${BASH_REMATCH[1]}" "${BASH_REMATCH[2]}" "${BASH_REMATCH[3]}" "${BASH_REMATCH[5]:-1000000}"
}

if [[ "${1:-}" == --update ]]; then
    mode=update
    [[ $# -eq 1 || $# -eq 3 ]] || fail 'Use --update, or start the updater from the Prism Dock menu.'
    if [[ $# -eq 3 ]]; then
        app="$2"
        owner_pid="$3"
        [[ "$owner_pid" =~ ^[0-9]+$ ]] || fail 'Invalid Prism launcher process.'
    fi
elif [[ "${1:-}" == --package && $# -eq 4 ]]; then
    dmg="$2"
    [[ "$dmg" == /* ]] || dmg="$PWD/$dmg"
    expected="$3"
    version="$4"
    [[ "$version" == *-beta.* ]] || channel=stable
elif [[ $# -ne 0 ]]; then
    fail 'Use install-macos.sh [--update] or --package DMG SHA256 VERSION.'
fi

if [[ -z "${app:-}" ]]; then
    app="$user_app"
    if [[ ! -e "$app" && ! -L "$app" && ( -e "$system_app" || -L "$system_app" ) ]]; then app="$system_app"; fi
fi
[[ "$app" == "$user_app" || "$app" == "$system_app" ]] || fail 'Move Codex Prism to Applications before updating it.'
parent="${app%/*}"
[[ ! -L "$parent" && ! -L "$app" ]] || fail 'Choose a local Applications folder for Codex Prism.'
installed="$app/Contents/Resources/native/release.json"
if [[ -e "$app" ]]; then
    [[ "$(read_key "$app/Contents/Info.plist" CFBundleIdentifier)" == "$bundle_id" ]] || fail 'The app at the destination belongs to another product.'
    if [[ -z "$dmg" && -f "$installed" ]]; then
        channel="$(read_key "$installed" channel)"
        [[ "$channel" == preview || "$channel" == stable ]] || fail 'Install a public DMG to use updates from a development build.'
    fi
elif [[ "$mode" == update ]]; then
    fail 'Install Codex Prism in Applications first.'
fi

asset='Codex-Prism-macOS-universal.dmg'
index=macos
if [[ "$channel" == preview ]]; then
    asset='Codex-Prism-macOS-universal-preview.dmg'
    index=macos-preview
fi

if [[ "$parent" == "$HOME/Applications" ]]; then /bin/mkdir -p "$parent"; fi
[[ -d "$parent" && -w "$parent" ]] || fail 'Choose a writable Applications folder or use Finder to replace Codex Prism.'
scratch="$(/usr/bin/mktemp -d "$parent/.codex-prism-install.XXXXXX")"
mount="$scratch/volume"
lock_path="$parent/.codex-prism-update.lock"
mounted=false
locked=false
previous="$scratch/previous.app"
cleanup() {
    if [[ -e "$previous" && ! -e "$app" && ! -L "$app" ]]; then
        /bin/mv "$previous" "$app" || printf 'Your previous version is at %s\n' "$previous" >&2
    fi
    if $mounted; then
        /usr/bin/hdiutil detach "$mount" -quiet || printf 'Eject the Codex Prism disk image in Finder.\n' >&2
    fi
    if { ! $mounted || ! /sbin/mount | /usr/bin/grep -Fq " on $mount ("; } &&
        { [[ ! -e "$previous" ]] || [[ -e "$app" ]]; } && [[ "$scratch" == "$parent"/.codex-prism-install.* ]]; then
        /bin/rm -rf -- "$scratch"
    fi
    if $locked; then /bin/rmdir "$lock_path"; fi
}
trap cleanup EXIT
trap 'exit 1' HUP INT TERM

download() {
    /usr/bin/curl --fail --silent --show-error --location --max-redirs 4 --proto '=https' --proto-redir '=https' \
        --connect-timeout 15 --max-time 180 --retry 1 --max-filesize "$3" --output "$2" "$1"
}

if [[ -z "$dmg" ]]; then
    printf '%s\n' 'Checking the macOS release of Codex Prism...'
    manifest="$scratch/release.json"
    download "https://raw.githubusercontent.com/$repository/release-index/$index.json" "$manifest" 8192
    [[ "$(read_key "$manifest" schema)" == 1 && "$(read_key "$manifest" channel)" == "$channel" &&
        "$(read_key "$manifest" asset)" == "$asset" ]] || fail 'The macOS release index is invalid.'
    version="$(read_key "$manifest" version)"
    expected="$(read_key "$manifest" sha256)"
    size="$(read_key "$manifest" bytes)"
    [[ "$size" =~ ^[1-9][0-9]{0,8}$ ]] && [[ "$size" -le 268435456 ]] || fail 'The macOS release size is invalid.'
fi
next="$(version_key "$version")" || fail 'The macOS release version is invalid.'
[[ "$expected" =~ ^[a-f0-9]{64}$ ]] || fail 'The macOS release SHA-256 is invalid.'
if [[ "$channel" == preview ]]; then
    [[ "$version" == *-beta.* ]] || fail 'The macOS preview version is invalid.'
else
    [[ "$version" != *-beta.* ]] || fail 'The stable macOS version is invalid.'
fi

already_installed() {
    [[ -f "$installed" ]] || return 1
    local local_version current
    local_version="$(read_key "$installed" version)" || fail 'The installed Prism version is unreadable.'
    current="$(version_key "$local_version")" || fail 'The installed Prism version is invalid.'
    if [[ "$next" == "$current" || "$next" < "$current" ]]; then
        printf 'Codex Prism %s is up to date.\n' "$local_version"
        exit 0
    fi
}
already_installed || true

if [[ -z "$dmg" ]]; then
    dmg="$scratch/$asset"
    printf 'Downloading Codex Prism %s...\n' "$version"
    download "https://github.com/$repository/releases/download/v$version/$asset" "$dmg" "$size"
    [[ "$(/usr/bin/stat -f %z "$dmg")" == "$size" ]] || fail 'The downloaded DMG has an unexpected size.'
fi
[[ -f "$dmg" ]] || fail 'The Codex Prism DMG is missing.'
digest="$(/usr/bin/shasum -a 256 -- "$dmg")"
[[ "${digest%% *}" == "$expected" ]] || fail 'The downloaded DMG failed its SHA-256 verification.'
/usr/bin/hdiutil verify "$dmg" -quiet
/bin/mkdir "$mount"
/usr/bin/hdiutil attach "$dmg" -readonly -nobrowse -noautoopen -mountpoint "$mount" -quiet
mounted=true
source_app="$mount/$app_name"
source_version="$source_app/Contents/Resources/native/release.json"
[[ -d "$source_app" && ! -L "$source_app" && "$(read_key "$source_app/Contents/Info.plist" CFBundleIdentifier)" == "$bundle_id" &&
    "$(read_key "$source_version" version)" == "$version" && "$(read_key "$source_version" channel)" == "$channel" ]] || fail 'The DMG reports a different Codex Prism version.'
/usr/bin/codesign --verify --deep --strict "$source_app"
if [[ "$channel" == stable ]]; then /usr/sbin/spctl --assess --type execute "$source_app"; fi
candidate="$scratch/next.app"
/usr/bin/ditto --rsrc --extattr --qtn "$source_app" "$candidate"
/usr/bin/codesign --verify --deep --strict "$candidate"
if ! /usr/bin/xattr -p com.apple.quarantine "$candidate" >/dev/null 2>&1; then
    quarantine="$(printf '0081;%x;Codex Prism;' "$(/bin/date +%s)")"
    /usr/bin/xattr -w com.apple.quarantine "$quarantine" "$candidate"
fi

/bin/mkdir "$lock_path" 2>/dev/null || fail 'Another Codex Prism installation is in progress.'
locked=true
while read -r pid; do
    [[ -z "$pid" || "$pid" == "$owner_pid" ]] || fail 'Quit Codex Prism from its Dock menu and try again.'
done < <(/usr/bin/pgrep -x 'Codex Prism' || true)
already_installed || true
if [[ -e "$app" ]]; then /bin/mv "$app" "$previous"; fi
/bin/mv "$candidate" "$app"
printf 'Codex Prism %s is ready at %s.\n' "$version" "$app"
