## Why

La autenticación actualmente crea sesiones firmadas, pero la revocación efectiva, la autorización completa por operación y la separación de datos de cuenta frente a membresía requieren un contrato de comportamiento verificable. Este cambio define el acceso seguro sin alterar por suposición la matriz de roles existente.

## What Changes

- Exigir autorización en servidor con denegación predeterminada para cada operación protegida, respetando la matriz de permisos, protegiendo la última membresía administradora activa y evitando autoescalamiento.
- Mantener respuestas mínimas sin credenciales, hashes ni tokens, y separar cambios de perfil global de cambios de membresía por empresa.
- Hacer que revocaciones, bajas o desactivaciones de usuario, membresía o empresa surtan efecto en solicitudes posteriores tanto en API como en páginas protegidas.
- Revocar sesiones emitidas antes de un restablecimiento de contraseña mediante una versión de sesión persistida por usuario y validada en API y SSR.
- Preservar los flujos autenticados de onboarding, listado/selección de empresa y logout para cuentas válidas sin empresa activa.

**Criterios de aceptación:** solicitudes sin permiso son rechazadas en servidor; ningún endpoint devuelve secretos; cambios de membresía no alteran campos globales de la cuenta; una cuenta válida sin empresa puede completar onboarding/listar empresas propias pero no acceder al inventario; con varias empresas solo puede seleccionar una membresía activa; una cuenta desactivada se rechaza en ambos ámbitos; una membresía/empresa revocada bloquea workspace en la siguiente solicitud; un JWT previo a reset se rechaza en API/SSR y un login nuevo válido vuelve a autorizar; JWT sin versión se rechazan; no se puede dejar la empresa sin una membresía administradora activa ni conceder permisos que quien cambia la membresía no tenga.

**Fuera de alcance:** redefinir roles/permisos, cambiar lógica de inventario, diseñar interfaces visuales o implementar recuperación por correo (cambio separado).

## Capabilities

### New Capabilities
- `acceso-y-membresias`: autorización, ciclo de vida de sesión y gestión segura de membresías.

### Modified Capabilities

Ninguna.

## Impact

`src/server/plugins/auth.ts`, `src/server/plugins/jwt.ts`, `src/lib/dal.ts`, `src/lib/jwt.ts`, `src/core/session.ts`, `src/server/db/schema.ts`, todos los emisores de JWT API/SSR, controladores y servicios de `src/models/auth` y `src/models/memberships`, rutas/pruebas. Decisiones aprobadas el 2026-10-30: proteger la última membresía administradora activa; no permitir concesión de privilegios; validar versión de sesión con migración y reautenticación de JWT legacy sin claim. La implementación del repositorio está completada según las 10 tareas marcadas en `tasks.md`; el código incluye la validación de sesión y alcance, permisos de servidor, respuestas explícitas y controles de membresía descritos en este cambio. Esto no acredita el estado de producción: en este trabajo no se aplicó la migración SQL aditiva `db/migrations/20261030_session_version.sql` ni se verificó ningún despliegue; el estado de la base de datos de producción es desconocido. Activar el requisito de claim implica re-login para sesiones legacy. Roles, empresa y membresía se obtienen de datos vigentes en DB para operaciones de workspace, no del claim JWT.
