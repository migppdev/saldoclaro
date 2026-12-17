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
  for attempt in {1..5}; do
    sleep 2
    adb shell uiautomator dump /sdcard/saldo-ui.xml >/dev/null || continue
    adb exec-out cat /sdcard/saldo-ui.xml > build/screens/ui.xml
    if grep -Fq "$caption" build/screens/ui.xml; then result=0; break; fi
  done
  adb exec-out screencap -p > "build/screens/$section.png"
  # WebView 101 puede devolver solo el título del documento tras navegar.
  # En ese caso comprobar dos textos independientes en la captura visible.
  if [ "$result" != 0 ] && [ "$section" = prestamos ] && command -v tesseract >/dev/null; then
    tesseract "build/screens/$section.png" stdout -l eng --psm 6 > build/screens/texto.txt
    if grep -Fqi 'Deuda pendiente' build/screens/texto.txt &&
       grep -Eqi 'Mis pr.stamos|Calendario de pagos' build/screens/texto.txt; then
      echo 'Se verificaron los préstamos y la deuda pendiente en la captura.'
      return 0
    fi
  fi
  if [ "$result" != 0 ]; then
    adb logcat -d -s chromium WebViewFactory | tail -15
    grep -oE '(text|content-desc)="[^"]+"' build/screens/ui.xml | tail -40
    echo "No se encontró $caption"
    exit 1
  fi
}
check_screen inicio 'Saldo total'
# Esperar a que las fuentes y las barras del sistema se estabilicen.
for modo in accesibilidad geometria; do
  sleep 3
  adb shell uiautomator dump /sdcard/saldo-ui.xml >/dev/null
  adb exec-out cat /sdcard/saldo-ui.xml > build/screens/ui.xml
  if ! grep -Fq 'Saldo total' build/screens/ui.xml; then break; fi
  python3 - "$modo" <<'PY'
import re, subprocess, sys, xml.etree.ElementTree as ET
nodes=list(ET.parse("build/screens/ui.xml").iter("node"))
def bounds(node):
    return list(map(int,re.findall(r'\d+',node.get("bounds"))))
if sys.argv[1]=='accesibilidad':
    tab=next(n for n in reversed(nodes) if "Préstamos" in (n.get("text"),n.get("content-desc")))
    x,y,r,b=bounds(tab)
    px,py=(x+r)//2,(y+b)//2
    if r<=x or b<=y:
        sys.exit(0)
else:
    # Comprobar la posición visual de la pestaña en la barra inferior de un teléfono.
    web=next(n for n in nodes if n.get('class')=='android.webkit.WebView')
    x,y,r,b=bounds(web)
    density=int(subprocess.check_output(['adb','shell','wm','density'],text=True).split()[-1])/160
    if (r-x)/density > 935:
        sys.exit(0)
    px,py=round(x+(r-x)*3.3/4.8),round(b-34*density)
print("Pestaña Préstamos",sys.argv[1],px,py,flush=True)
subprocess.run(["adb","shell","input","tap",str(px),str(py)],check=True)
PY
done
check_screen prestamos 'Mis préstamos'
