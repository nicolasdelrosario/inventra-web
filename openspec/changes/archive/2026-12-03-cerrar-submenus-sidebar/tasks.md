## 1. Especificación y diagnóstico
- [x] 1.1 Reproducir el desajuste con el historial y el panel móvil persistente en Chromium con una demo sintética.
- [x] 1.2 Identificar la inicialización de estado única y la falta de cierre al navegar.
## 2. Corrección y pruebas
- [x] 2.1 Corregir el comportamiento y añadir `tests/browser/sidebar.js`. Ejecutarlo con `playwright-cli run-code --filename tests/browser/sidebar.js` en una sesión demo local.
- [x] 2.2 Verificar alternancia, exclusividad, Enter, Espacio, Escape, movimiento reducido, historial y cierre móvil en Chromium. Verificar también el panel oscuro a 320 px sin desbordamiento.
## 3. Verificación
- [x] 3.1 Ejecutar lint, typecheck, compilación Next con Webpack en una copia local y pruebas focalizadas. Validar y archivar en OpenSpec.
