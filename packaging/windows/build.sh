#!/usr/bin/env bash
set -euo pipefail

if [[ $# -lt 1 || $# -gt 2 || ($# -eq 2 && $2 != --paper-doll) ]]; then
  echo 'Uso: packaging/windows/build.sh /caminho/TRIBO-Windows-x64.zip [--paper-doll]' >&2
  exit 2
fi

output="$(realpath -m "$1")"
root="$(cd "$(dirname "$0")/../.." && pwd)"
node_version="24.22.3"
stage="$(mktemp -d "${TRIBO_WINDOWS_STAGE_ROOT:-/tmp}/tribo-windows.XXXXXX")"
trap 'rm -rf "$stage"' EXIT
package="$stage/TRIBO"
mkdir -p "$package/jogo" "$(dirname "$output")"

cd "$root"
npm run check
build_args=(--outDir "$package/jogo/dist")
launcher_flags='-s -w -H windowsgui'
readme=LEIA-ME.txt
if [[ ${2:-} == --paper-doll ]]; then
  build_args+=(--mode paper-doll-windows)
  launcher_flags+=' -X main.buildID=tribo-expansao-02-piloto -X main.databaseName=paper-doll-piloto.sqlite'
  launcher_flags+=' -X main.entryPath=/tools/paper-doll/windows.html'
  readme=LEIA-ME-PAPER-DOLL.txt
fi
npm run build -- "${build_args[@]}"
npm exec -- tsc --target ES2023 --module NodeNext --moduleResolution NodeNext \
  --strict --esModuleInterop --skipLibCheck --rootDir . --outDir "$package/jogo" \
  --ignoreConfig server/index.ts
cp server/schema.sql "$package/jogo/server/"
cp -r server/migrations "$package/jogo/server/"
cp package.json package-lock.json "$package/jogo/"
npm --prefix "$package/jogo" ci --omit=dev --omit=optional --ignore-scripts --no-audit --no-fund

base="https://nodejs.org/dist/v$node_version"
curl --fail --silent --show-error --location --retry 2 "$base/win-x64/node.exe" -o "$package/jogo/node.exe"
curl --fail --silent --show-error --location --retry 2 "$base/SHASUMS256.txt" -o "$stage/SHASUMS256.txt"
(
  cd "$package/jogo"
  sed -n 's@  win-x64/node.exe$@  node.exe@p' "$stage/SHASUMS256.txt" | sha256sum -c -
)
curl --fail --silent --show-error --location --retry 2 "https://raw.githubusercontent.com/nodejs/node/v$node_version/LICENSE" -o "$package/jogo/LICENSE-Node.js.txt"
CGO_ENABLED=0 GOOS=windows GOARCH=amd64 "${GO:-go}" build -trimpath -ldflags="$launcher_flags" \
  -o "$package/Jogar TRIBO.exe" "$root/packaging/windows/launcher_windows.go"
cp "$root/packaging/windows/$readme" "$package/LEIA-ME.txt"
archive="$stage/TRIBO.zip"
(cd "$stage" && zip -9qr "$archive" TRIBO)
mv -f "$archive" "$output"
printf '%s\n' "$output"
