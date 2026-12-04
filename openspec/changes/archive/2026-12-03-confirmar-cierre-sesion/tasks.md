# Tasks

## 1. Cerrar sesión

- [x] 1.1 Manejar fallo y limpiar el estado solo al confirmar el éxito.
- [x] 1.2 Verificar en Chromium un `503` simulado, la sesión aún activa y un reintento exitoso seguido de `401`. Ejecutar `playwright-cli run-code --filename tests/browser/logout.js` con una sesión local sintética.
- [x] 1.3 Ejecutar lint, typecheck, pruebas y `pnpm build` en una copia aislada. Validar y archivar OpenSpec.
