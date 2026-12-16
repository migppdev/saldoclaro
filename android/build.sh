#!/usr/bin/env bash
# Ejecutar tras compilar la web. El almacén y sus credenciales se mantienen fuera del repositorio.
set -euo pipefail
cd "$(dirname "$0")/.."
: "${ANDROID_HOME:?Indica la ruta al SDK de Android}"
: "${SALDO_KEYSTORE:?Indica la ruta del almacén privado de firma}"
: "${SALDO_PASS_FILE:?Indica el archivo privado con la contraseña}"
tools="$ANDROID_HOME/build-tools/35.0.0"
platform="$ANDROID_HOME/platforms/android-35/android.jar"
mkdir -p build downloads
out=$(mktemp -d "$PWD/build/android.XXXXXXXX")
mkdir -p "$out"/{classes,assets,dex}
cp web/index.html "$out/assets/"
"$tools/aapt2" compile --dir android/res -o "$out/res.zip"
"$tools/aapt2" link -I "$platform" --manifest android/AndroidManifest.xml \
  -A "$out/assets" -o "$out/app.apk" "$out/res.zip"
if [[ -n "${ECJ_JAR:-}" ]]; then
  java -jar "$ECJ_JAR" -1.8 -proc:none -bootclasspath "$platform:$tools/core-lambda-stubs.jar" -d "$out/classes" android/src/*.java
else
  javac -encoding UTF-8 -source 8 -target 8 -bootclasspath "$platform:$tools/core-lambda-stubs.jar" -d "$out/classes" android/src/*.java
fi
"$tools/d8" --min-api 26 --lib "$platform" --output "$out/dex" "$out"/classes/dev/migpp/saldoclaro/*.class
(cd "$out/dex" && zip -q -0 ../app.apk classes.dex)
"$tools/zipalign" -f -p 4 "$out/app.apk" "$out/aligned.apk"
apk=downloads/SaldoClaro-1.0.0.apk
"$tools/apksigner" sign --ks "$SALDO_KEYSTORE" --ks-key-alias saldoclaro \
  --ks-pass "file:$SALDO_PASS_FILE" --v4-signing-enabled false --out "$apk" "$out/aligned.apk"
"$tools/apksigner" verify --verbose --print-certs "$apk"
"$tools/zipalign" -c -p 4 "$apk"
zip -q -j -X downloads/SaldoClaro-web-1.0.0.zip web/index.html
sha256sum "$apk" web/index.html downloads/SaldoClaro-web-1.0.0.zip > SHA256SUMS
