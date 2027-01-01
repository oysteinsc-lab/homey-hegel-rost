#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
version=$(node -p 'require("./app.json").version')
package_version=$(node -p 'require("./package.json").version')
if [[ ! "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ || "$version" != "$package_version" ]]; then
  echo "Expected matching X.Y.Z versions in app.json and package.json" >&2
  exit 1
fi
if [[ "${GITHUB_REF_TYPE:-}" == tag ]]; then
  tag="${GITHUB_REF_NAME:?Missing version tag}"
  if [[ ! "$tag" =~ ^v([0-9]+\.[0-9]+\.[0-9]+)(-(alpha|beta|rc)\.?[0-9]+)?$ ]]; then
    echo "Expected vX.Y.Z, optionally followed by -alpha1, -beta1 or -rc1" >&2
    exit 1
  fi
  if [[ "${BASH_REMATCH[1]}" != "$version" ]]; then
    echo "$tag does not match app version $version" >&2
    exit 1
  fi
  version="${tag#v}"
else
  revision="${GITHUB_SHA:-local}"
  version="$version-dev.${revision:0:8}"
fi
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
mkdir -p "$stage/Rost"
# Explicit inputs keep local configuration, VCS data and build output out of releases.
cp -R app.js app.json package.json drivers assets lib test README.md README.no.md README.txt README.no.txt .homeychangelog.json LICENSE .homeyignore "$stage/Rost/"
sed 's/\r$//;s/$/\r/' scripts/Installer.cmd > "$stage/Installer.cmd"
cp README.no.md "$stage/LES-MEG.md"
if find "$stage" -type l | grep -q .; then
  echo "Refusing to package symbolic links" >&2
  exit 1
fi
out="$PWD/dist"
mkdir -p "$out"
if [[ -n "$(ls -A "$out")" ]]; then
  echo "Move previous dist contents before packaging" >&2
  exit 1
fi
file="Rost-Lokal-$version.zip"
(cd "$stage" && zip -qr "$out/$file" Rost Installer.cmd LES-MEG.md)
(cd "$out" && unzip -tq "$file" && sha256sum "$file" > SHA256SUMS.txt)
