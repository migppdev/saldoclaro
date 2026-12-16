# SaldoClaro

SaldoClaro reúne el saldo de tus cuentas, los movimientos del mes y los próximos pagos. Funciona sin conexión en Android y en la web. El registro es manual y los datos permanecen en el dispositivo.

<p align="center">
  <img src="docs/movil.png" width="24%" alt="Inicio en móvil con datos de ejemplo">
  &nbsp;
  <img src="docs/web.png" width="73%" alt="Resumen en escritorio con datos de ejemplo">
</p>

## Versión 1.0.0

| Plataforma | Archivo | Requisitos |
| --- | --- | --- |
| Android | [APK firmado](https://github.com/migppdev/saldoclaro/raw/refs/heads/main/downloads/SaldoClaro-1.0.0.apk) | Android 8 o posterior y Android System WebView actualizado |
| Web | [Web en ZIP](https://github.com/migppdev/saldoclaro/raw/refs/heads/main/downloads/SaldoClaro-web-1.0.0.zip) · [HTML autónomo](web/index.html) | Navegador moderno con almacenamiento local habilitado |

[Versiones en GitHub](https://github.com/migppdev/saldoclaro/releases) · [Sumas SHA-256](SHA256SUMS) · [Notas técnicas](docs/tecnica.md)

El acceso público al repositorio es de **solo consulta**. Los archivos de distribución están destinados al titular y a personas autorizadas. Se aplican las condiciones de [LICENSE](LICENSE).

## Primeros pasos

1. En Android, abre el APK firmado. En la web, extrae el ZIP y abre `index.html` con tu navegador o sirve la carpeta `web/` desde un origen HTTPS de confianza.
2. Explora el **Modo demo** con un perfil ficticio. Toca **Modo demo** para crear tu perfil y elegir una sola moneda para todas las cuentas.
3. Introduce el saldo de hoy de tu primera cuenta. Pulsa **Saldo total** para añadir otras. Si introduces movimientos históricos, ajusta el saldo inicial para evitar contabilizarlos dos veces.
4. Usa **+** para registrar ingresos, gastos o traspasos. El icono del ojo oculta los importes del resumen.
5. En **Perfil y ajustes → Copia de seguridad**, exporta periódicamente una copia cifrada. Conserva la contraseña en un lugar seguro.

## Préstamos y pagos

- En **Préstamos → Añadir préstamo**, elige **Nuevo** si vas a recibir el dinero. Marca la opción de abono solo si todavía no figura en tu saldo. La financiación queda fuera de los ingresos mensuales.
- Elige **Ya existente** e introduce el capital pendiente, el TIN anual, los meses restantes y la fecha de la próxima cuota. El importe original es opcional y permite ver el porcentaje amortizado. No se añade el préstamo al saldo.
- La tabla de amortización estima cuotas mensuales a tipo fijo, con intereses sobre el capital pendiente y ajuste final por redondeo. No incluye comisiones ni seguros.
- Toca un vencimiento para registrar el pago. Los avisos aparecen dentro de la aplicación. Cada confirmación descuenta el gasto de la cuenta y actualiza la deuda. Para corregirlo, abre el último movimiento de la serie y pulsa **Deshacer pago**. No se realizan operaciones bancarias.

## Planificación y salud financiera

El selector de mes cambia los movimientos, los ingresos, los gastos y el consumo de los presupuestos. El saldo total y los pagos pendientes reflejan la situación actual. Las metas de ahorro son referencias manuales y no retiran dinero.

La puntuación orientativa combina la reserva de emergencia (40 puntos), el margen mensual (30) y el peso de las cuotas sobre los ingresos (30). La referencia de reserva es de tres meses para personas asalariadas o jubiladas y de seis para los demás perfiles. La situación laboral no resta puntos directamente. **Ver análisis** muestra los cálculos y permite editar el perfil. No es una evaluación de solvencia.

## Privacidad y copias

El APK no solicita acceso a Internet. Cada instalación, navegador y origen web guarda su propio perfil en almacenamiento local sin cifrado adicional de la aplicación. El bloqueo del dispositivo ayuda a protegerlo. Evita la navegación privada y los equipos compartidos. Desinstalar, borrar los datos o cambiar la ubicación del HTML puede hacer que pierdas acceso al perfil.

Para cambiar de dispositivo, exporta la copia cifrada y restáurala en el nuevo dispositivo con la misma contraseña. **Restaurar reemplaza el perfil local**. No hay sincronización automática ni recuperación de contraseñas.

## Derechos

© 2026 migppdev. Todos los derechos reservados sobre el contenido propio. Consulta las excepciones legales y de GitHub en [LICENSE](LICENSE). Las dependencias, los iconos y las fuentes de terceros conservan [sus licencias](THIRD_PARTY.txt). Las marcas de ejemplo pertenecen a sus titulares.
