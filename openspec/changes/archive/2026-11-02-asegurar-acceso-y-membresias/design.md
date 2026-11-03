## Context

`authPlugin` verifica firma/esquema del JWT y define `requirePermission`, no encontrado aplicado a endpoints; los JWT API expiran en 8 h. `getSession`/`verifySession` en `src/lib/dal.ts` verifican JWT sin consultar estado vigente de cuenta, empresa o membresía. La matriz existente está en `src/lib/rbac/permissions.ts` y `roles.ts`. Servicios de membresía devuelven registros completos de `users`; `update` modifica también el usuario global. Véase `proposal.md` para motivación y specs para el contrato observable.

## Goals / Non-Goals

**Goals:** Aplicar autorización en servidor según la matriz y denegar por defecto; compartir validación de sesión vigente entre API y SSR; emitir respuestas con campos explícitos.

**Non-Goals:** Redefinir roles, rehacer inventario o implementar entrega de recuperación por correo.

## Decisions

- No confiar en claims de JWT como autoridad: validar cuenta activa y `sessionVersion` en cada solicitud autenticada. Rutas de cuenta (`/auth/my-companies`, `/auth/switch-company`, `/auth/logout`, `POST /companies`) requieren cuenta válida pero no empresa activa. Operaciones del workspace, incluido `/companies/my-company` GET/PATCH e inventario, requieren además empresa y membresía vigentes.
- En operaciones de workspace resolver empresa, rol y estado solo desde DB; no confiar en claims `companyId`/`role`. Listado/selección usan membresías activas (`AuthService.getMyCompanies`/`switchCompany` observado); seleccionar empresa actualiza JWT con contexto vigente. API (`authPlugin`/rutas) y SSR (`getSession`/`verifySession`) comparten la clasificación, sin exigir rol cuando la operación es de cuenta y aún no existe rol.
- Decisión aprobada 2026-10-30: añadir `sessionVersion` entero no nulo con default `0` a usuario. Todos los emisores JWT —incluidos `ctx.jwt.sign` de API y `signToken` SSR y cualquier otro caller— incluirán la versión actual; API y SSR compararán el claim con DB en cada solicitud autenticada. Claim ausente, no entero o distinto se rechaza; no se acepta silenciosamente un token legacy, por lo que requiere re-login. La autenticación consulta la versión actual al emitir sesión. Esta comparación revoca sesiones; empresa, membresía y rol se consultan desde DB únicamente para operaciones workspace.
- La recuperación incrementará `sessionVersion` en la misma transacción que cambia contraseña y consume el token. Así los JWT ya emitidos quedan obsoletos de forma exacta, sin depender de la granularidad temporal de `iat` ni comparar marcas de tiempo. Alternativa considerada: guardar `passwordChangedAt` y contrastarlo con `iat`; se descarta porque precisión/unidades/igualdad temporal pueden aceptar tokens emitidos en el mismo segundo y complica ambos validadores.
- La versión persistida requiere una migración aditiva y rollout coordinado, pero es preferible a aceptar hasta expiración JWT revocados o añadir una tabla/dependencia de sesiones. Todas las rutas de emisión/validación deben desplegar juntas; tokens antiguos sin `sessionVersion` se rechazan y requieren inicio de sesión explícito, no se presume conversión transparente.
- Asociar cada operación de controladores/rutas a los permisos existentes y rechazar por defecto; no inferir permisos desde UI. Emitir DTOs mediante selección explícita de columnas, separando edición de perfil global de rol/estado de membresía.
- Decisión aprobada 2026-10-30: una membresía ADMIN o SUPER_ADMIN activa de una cuenta activa cuenta como administrador; no eliminar, desactivar ni degradar una membresía si deja cero administradores activos. ADMIN y SUPER_ADMIN son equivalentes para esta comprobación, sin redefinir la matriz; la comprobación se limita a la empresa activa, no introduce un superusuario global. El conteo se hace dentro de una transacción que bloquea la fila de la empresa, vuelve a leer al actor después del lock y evalúa estado vigente.
- Decisión aprobada 2026-10-30: comparar el conjunto efectivo de permisos antes y después del cambio; permitir solo si el actor ya posee todos los permisos del resultado. No ordenar ni comparar nombres de roles. ADMIN y SUPER_ADMIN se evalúan según sus conjuntos de permisos vigentes; no se redefine la matriz. Aplica únicamente a la empresa activa.
- Las altas de membresía mediante `POST CREATE_USER` se autorizan con los permisos actuales del actor y no pueden conceder un conjunto superior al suyo. Operaciones producto-proveedor requieren `READ_PRODUCT` o `UPDATE_PRODUCT`; variantes/opciones requieren `VARIANT`. PATCH de rol/estado comprueba únicamente permisos que cambian efectivamente.
- El mapeo final de endpoints a permisos se realiza mediante inventario explícito de rutas/controladores contra `src/lib/rbac/permissions.ts` y `roles.ts`, sin crear ni modificar una mutación de permisos/roles. PATCH de membresía queda limitado a rol/estado: la edición de perfil global queda fuera de alcance y no se agrega una API de perfil.

## Risks / Trade-offs

- Consultas por solicitud añaden latencia/carga y dependen de DB → validar siempre usuario/versión y consultar membresía/empresa solo para workspace; no cachear de modo que anule revocación efectiva.
- Cambiar respuestas completas por DTOs puede afectar consumidores → inventariar usos y probar contratos antes de retirar campos.
- Omitir rutas en el mapeo deja huecos → inventariar controladores y probar denegaciones para cada grupo de permisos.
- JWT legacy sin claim dejará sesiones cerradas tras activar validación estricta → comunicar reautenticación necesaria y desplegar emisores/validadores coordinadamente; rollback no debe aceptar tokens con versión obsoleta.

## Migration Plan

Decisión técnica aprobada 2026-10-30. Por no existir baseline Drizzle, la migración SQL se coordina y mantiene aditiva/manual; no se genera un `CREATE` completo versionado. El SQL de migración generado es aditivo; NO está aplicado a la base de datos y requiere confirmación antes de aplicarlo. 1) Aplicar `users.session_version` con default `0`, sin invalidar datos de cuenta. 2) Actualizar coordinadamente todos los emisores y validadores para claim obligatorio y comparación DB en API/SSR, con alcance de cuenta/workspace explícito. 3) JWT antiguos sin claim requieren re-login explícito. 4) Integrar el incremento en reset transaccional y probar rechazo de tokens previos. Rollback seguro puede revertir código solo si no vuelve a aceptar tokens con versión obsoleta; si no se puede conservar esa garantía, detener rollout en vez de relajar validación.

## Open Questions

- El mapeo de endpoints a permisos se completará mediante inventario explícito, sin alterar la matriz actual.
- Los campos de perfil global y su operación de edición quedan fuera de alcance; PATCH de membresía solo incluye rol/estado.
