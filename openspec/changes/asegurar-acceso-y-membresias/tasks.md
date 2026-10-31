## 1. Inventariar y asegurar autorización

- [x] 1.1 Inventariar rutas/controladores de `src/models/*/mvc/controller.ts` y mapear cada operación a permisos de `src/lib/rbac/permissions.ts` y `roles.ts`, sin alterar la matriz por defecto.
- [x] 1.2 Aplicar autorización de servidor con denegación predeterminada y probar accesos permitidos/denegados por rol.
- [x] 1.3 Aplicar la política aprobada de último administrador y no concesión de permisos; añadir pruebas de límites.

## 2. Membresía, respuestas y sesiones

- [x] 2.1 Separar mutaciones de perfil global y membresía en `src/models/memberships/mvc/service.ts`/controlador y emitir respuestas explícitas sin secretos.
- [x] 2.2 Añadir `sessionVersion` en `src/server/db/schema.ts` con migración aditiva y tipo/carga de sesión coherentes en `src/core/session.ts`; la migración generada no se aplica a DB sin confirmación.
- [x] 2.3 Inventariar y actualizar todos los emisores (`src/server/plugins/jwt.ts`, `src/lib/jwt.ts` y callers) para incluir la versión; validar claim obligatorio y estado vigente DB en `src/server/plugins/auth.ts` y `src/lib/dal.ts` para API y SSR.
- [x] 2.4 Separar rutas de cuenta sin empresa (onboarding/crear empresa, listar/seleccionar, logout) de rutas workspace que requieren empresa, membresía y rol; validar usuario activo en ambos ámbitos y no exigir rol para operaciones de cuenta.
- [x] 2.5 Coordinar con `completar-recuperacion-contrasena` el incremento transaccional tras reset; rechazar JWT legacy sin versión y comunicar re-login requerido, con rollout/rollback seguro.

## 3. Verificación

- [x] 3.1 Añadir pruebas negativas de autorización, respuestas sin secretos, cambios aislados de membresía, onboarding/listado sin empresa, selección solo de membresía activa, rechazo de cuenta desactivada en ambos alcances, revocación de membresía, JWT previo a reset rechazado en API/SSR y nuevo login válido, además de política crítica.
- [x] 3.2 Ejecutar pruebas focalizadas existentes, `pnpm lint` y `pnpm typecheck`.
