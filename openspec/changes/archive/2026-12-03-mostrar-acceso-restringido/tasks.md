# Tasks

## 1. Presentar la denegación de acceso

- [x] 1.1 Separar sesión inválida y permiso insuficiente en páginas y aplicar el guard en Auditoría.
- [x] 1.2 Verificar en Chromium Auditoría con Administrador y ejecutar `playwright-cli run-code --filename tests/browser/access-denied.js` con una sesión de Solo lectura para comprobar rechazo, navegación de regreso, sesión anónima y respuesta `403` de API.
- [x] 1.3 Ejecutar lint, typecheck, pruebas y `pnpm build`. Validar y archivar OpenSpec.
