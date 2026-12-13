#!/usr/bin/env bash
set -euo pipefail

root=$(cd "$(dirname "$0")/../.." && pwd)
android="$root/packaging/android"
sdk=${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}
if [[ -z "$sdk" ]]; then
  echo 'Defina ANDROID_HOME com o Android SDK.' >&2
  exit 1
fi
tools="$sdk/build-tools/35.0.0"
platform="$sdk/platforms/android-35/android.jar"
: "${TRIBO_ANDROID_KEYSTORE:?Informe o caminho do keystore de assinatura.}"
: "${TRIBO_ANDROID_STORE_PASSWORD:?Informe a senha do keystore.}"
export TRIBO_ANDROID_STORE_PASSWORD
output=${1:-"$root/dist-android/TRIBO-Android-RC4.apk"}
temp=$(mktemp -d)
trap 'rm -rf -- "$temp"' EXIT
mkdir -p "$temp/res/drawable-nodpi" "$temp/classes" "$temp/tests" "$temp/dex" "$(dirname "$output")"

# Em instalações com apenas JRE, o compilador Eclipse pode substituir o javac.
compiler=(javac --release 8)
if [[ -n "${TRIBO_ANDROID_ECJ_JAR:-}" ]]; then
  compiler=(java -jar "$TRIBO_ANDROID_ECJ_JAR" -source 8 -target 8)
fi
cp -R "$android/res/." "$temp/res/"
cp "$root/public/tribo-192.png" "$temp/res/drawable-nodpi/tribo.png"
"$tools/aapt2" compile --dir "$temp/res" -o "$temp/res.zip"
"$tools/aapt2" link -I "$platform" --manifest "$android/AndroidManifest.xml" \
  "$temp/res.zip" -o "$temp/app-unsigned.apk"

sources=("$android/src/com/ekdevelopers/tribo/"*.java)
"${compiler[@]}" -encoding UTF-8 -classpath "$platform" -d "$temp/classes" "${sources[@]}"
"${compiler[@]}" -encoding UTF-8 -classpath "$temp/classes" -d "$temp/tests" \
  "$android/tests/com/ekdevelopers/tribo/ServerAddressTest.java"
java -cp "$temp/tests:$temp/classes" com.ekdevelopers.tribo.ServerAddressTest

mapfile -t classes < <(find "$temp/classes" -name '*.class' | sort)
"$tools/d8" --min-api 26 --lib "$platform" --output "$temp/dex" "${classes[@]}"
zip -qj "$temp/app-unsigned.apk" "$temp/dex/classes.dex"
"$tools/zipalign" -f 4 "$temp/app-unsigned.apk" "$temp/app-aligned.apk"
"$tools/apksigner" sign --ks "$TRIBO_ANDROID_KEYSTORE" \
  --ks-key-alias "${TRIBO_ANDROID_KEY_ALIAS:-tribo}" \
  --ks-pass env:TRIBO_ANDROID_STORE_PASSWORD --v4-signing-enabled false \
  --out "$output" "$temp/app-aligned.apk"
"$tools/apksigner" verify --verbose "$output"
printf 'APK compilado: %s\n' "$output"
