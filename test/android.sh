#!/usr/bin/env bash
# Ejecutar únicamente en un emulador nuevo, sin datos personales.
set -euo pipefail
app=dev.migpp.saldoclaro
test "$(adb shell getprop ro.kernel.qemu | tr -d '\r')" = 1
if adb shell pm path "$app" | grep -q '^package:'; then
  echo 'Usa un emulador de pruebas sin instalaciones anteriores.'
  exit 1
fi
mkdir -p build/screens
adb install downloads/SaldoClaro-1.0.0.apk
adb shell input keyevent KEYCODE_WAKEUP
adb shell wm dismiss-keyguard
adb shell am start -W -n "$app/.MainActivity"
check_screen() {
  local section=$1 caption=$2 result=1
  for attempt in {1..10}; do
    sleep 2
    adb shell uiautomator dump /sdcard/saldo-ui.xml >/dev/null || continue
    adb exec-out cat /sdcard/saldo-ui.xml > build/screens/ui.xml
    if grep -Fq "$caption" build/screens/ui.xml; then result=0; break; fi
  done
  adb exec-out screencap -p > "build/screens/$section.png"
  if [ "$result" != 0 ]; then
    adb logcat -d -s AndroidRuntime chromium WebViewFactory | tail -40
    echo "No se encontró $caption"
    exit 1
  fi
}
check_screen inicio 'Saldo total'
python3 - <<'PY'
import re, subprocess, xml.etree.ElementTree as ET
for node in ET.parse("build/screens/ui.xml").iter("node"):
    if "Préstamos" in (node.get("text"),node.get("content-desc")):
        x,y,r,b=map(int,re.findall(r'\d+',node.get("bounds")))
        subprocess.run(["adb","shell","input","tap",str((x+r)//2),str((y+b)//2)],check=True)
        break
else:
    raise SystemExit("No se encontró la pestaña Préstamos")
PY
check_screen prestamos 'Mis préstamos'
