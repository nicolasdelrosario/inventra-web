# Tasks

## 1. Consulta de sesión cliente

- [x] 1.1 Retirar el proveedor y contexto de sesión sin consumidores.
- [x] 1.2 Verificar en Chromium portada, acceso y Resumen sin consulta global. La página de invitación sigue consultando `/api/v1/auth/me` y recibe `200` con una sesión activa.
- [x] 1.3 Ejecutar lint, typecheck, pruebas y `pnpm build` en una copia aislada. Validar y archivar OpenSpec.
