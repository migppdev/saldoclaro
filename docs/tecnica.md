# Notas técnicas de SaldoClaro

Documentación para el titular y las personas autorizadas.

## Distribución

La interfaz de React y TypeScript se genera con Vite. El archivo `web/index.html` integra código, tipografía e ilustraciones. El APK contiene ese mismo archivo, accesible desde un origen HTTPS virtual que el WebView resuelve localmente. La aplicación bloquea la navegación externa. Usa el selector de documentos de Android para las copias.

| Ruta | Función |
| --- | --- |
| `src/finance.ts` | Validación de datos, saldos en unidades de céntimo, préstamos, vencimientos y salud financiera |
| `src/backup.ts` | Exportación cifrada con AES-256-GCM y PBKDF2-SHA-256 con 600 000 iteraciones, sal aleatoria de 16 bytes e IV aleatorio de 12 bytes |
| `src/main.tsx`, `src/ui.tsx`, `src/forms.tsx`, `src/dialogs.tsx` | Navegación, formularios y componentes compartidos |
| `android/` | Actividad Java, recursos, manifiesto y compilación |
| `test/` | Pruebas financieras, de cifrado y de interfaz |
| `downloads/` | APK firmado y ZIP de la web |

## Web y pruebas

Con Node.js 24 y npm, desde la raíz del proyecto, ejecuta las tareas en este orden.

```sh
npm ci
npm test
npm run build
npx playwright install chromium
npm run test:ui
```

Si ya existe un Chromium compatible, se puede omitir la instalación y definir `CHROMIUM_PATH` con la ruta de su ejecutable. El escenario de interfaz usa un servidor HTTP temporal en la máquina local. Para desarrollo interactivo, ejecuta `npm run dev`.

## Android

Se necesitan Bash, zip, sha256sum, JDK 17 o 21, Android SDK Platform 35 y Build Tools 35.0.0. El script también admite el compilador Eclipse por medio de `ECJ_JAR`. El paquete es `dev.migpp.saldoclaro` y la versión mínima es API 26.

Configura las variables locales sin añadir credenciales al repositorio.

| Variable | Contenido |
| --- | --- |
| `ANDROID_HOME` | Directorio del SDK |
| `SALDO_KEYSTORE` | Ruta privada del almacén de firma con alias `saldoclaro` |
| `SALDO_PASS_FILE` | Ruta privada del archivo de contraseña del almacén |

```sh
npm run android
sha256sum -c SHA256SUMS
```

El script verifica la firma y la alineación del APK. La huella pública SHA-256 del certificado de la versión 1.0.0 es `943ba4f34796aef21ccecbb36a86775aedb38a9ddd0191a17834bba875203089`.

Para una actualización, conserva el identificador de paquete y la clave privada original. Incrementa `versionCode` y actualiza la versión del manifiesto, el nombre del archivo en el script, el paquete npm y la interfaz. Mantén una copia segura del almacén y sus credenciales fuera del repositorio. Perder la clave impide instalar actualizaciones sobre el APK existente.

## Datos

El perfil usa la clave de almacenamiento local `saldoclaro.v1`. La demo usa una clave separada. Una copia debe descifrarse y pasar el esquema de validación antes de que se ofrezca reemplazar los datos. El formato admite una moneda por perfil con dos decimales. Los importes de los movimientos se guardan en enteros y los préstamos redondean los intereses de cada periodo.

Las cuotas se cuentan por orden de confirmación. Las fechas de una serie se calculan desde el primer vencimiento y se ajustan al último día del mes cuando es necesario. Al editar una serie de recibos se conservan los gastos históricos y se inicia la serie nueva en la fecha elegida.
