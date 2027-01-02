#!/usr/bin/env bash
# Makes the Fire TV app from the page in ../out/firetv, with Google's own tools
# and nothing else. Run it as `npm run firetv` in tv/.
#   ANDROID_HOME      an Android SDK with build-tools 35 and platform 35
#   FIRETV_KEYSTORE   the owner's signing key for the store, with
#   FIRETV_KEY_PASS   its password. Without them the app is signed with a
#                     throwaway key: fine to try on a set, refused by the store.
set -euo pipefail
cd "$(dirname "$0")"
tools="${ANDROID_HOME:?set ANDROID_HOME to an Android SDK}/build-tools/35.0.0"
platform="$ANDROID_HOME/platforms/android-35/android.jar"
version=$(node -p "require('../../desktop/package.json').version")
code=$(node -p "'$version'.split('.').reduce((n, p) => n * 100 + +p, 0)")
out="../out/app.thereish.party_$version.apk"

rm -rf build && mkdir -p build/classes build/dex
"$tools/aapt2" compile --dir res -o build/res.zip
# minSdk 28 is Fire OS 7, whose web engine Amazon keeps up to date.
"$tools/aapt2" link -o build/app.apk -I "$platform" --manifest AndroidManifest.xml -A ../out/firetv \
  --min-sdk-version 28 --target-sdk-version 34 --version-name "$version" --version-code "$code" build/res.zip
javac -nowarn --release 17 -cp "$platform" -d build/classes $(find src -name '*.java')
"$tools/d8" --release --min-api 28 --lib "$platform" --output build/dex $(find build/classes -name '*.class')
(cd build/dex && zip -q ../app.apk classes.dex)
"$tools/zipalign" -f 4 build/app.apk build/aligned.apk

key="${FIRETV_KEYSTORE:-build/throwaway.jks}"
export FIRETV_KEY_PASS="${FIRETV_KEY_PASS:-throwaway}"
if [ -z "${FIRETV_KEYSTORE:-}" ]; then
  keytool -genkeypair -keystore "$key" -storepass:env FIRETV_KEY_PASS -keypass:env FIRETV_KEY_PASS \
    -alias party -keyalg RSA -keysize 2048 -validity 365 -dname CN=throwaway 2>/dev/null
fi
"$tools/apksigner" sign --ks "$key" --ks-pass env:FIRETV_KEY_PASS --out "$out" build/aligned.apk
"$tools/apksigner" verify --min-sdk-version 28 "$out"
echo "$out"
