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

`src/server/plugins/auth.ts`, `src/server/plugins/jwt.ts`, `src/lib/dal.ts`, `src/lib/jwt.ts`, `src/core/session.ts`, `src/server/db/schema.ts`, todos los emisores de JWT API/SSR, controladores y servicios de `src/models/auth` y `src/models/memberships`, rutas/pruebas. Decisiones aprobadas el 2026-10-30: proteger la última membresía administradora activa; no permitir concesión de privilegios; validar versión de sesión con migración y reautenticación de JWT legacy sin claim. La migración SQL generada es aditiva, pero NO está aplicada a la base de datos y no se aplicará sin confirmación. Activar el requisito de claim implica re-login para sesiones legacy. Roles y empresa se obtienen de membresía/empresa vigentes desde DB, no de la versión ni del claim. La matriz vigente se define en `src/lib/rbac/permissions.ts` y `src/lib/rbac/roles.ts`; `requirePermission` existe pero no se encontró su uso en endpoints. Los JWT API expiran en 8 h y actualmente no revalidan membresía. Esta propuesta documenta el contrato; la implementación está en curso, no se declara completa ni con aceptación verificada.
