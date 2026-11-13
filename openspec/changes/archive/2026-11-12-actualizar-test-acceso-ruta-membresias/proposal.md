# Proposal

## Why

La prueba de acceso aún esperaba que un POST retirado para crear membresías respondiera 403. La creación directa se sustituyó intencionalmente por invitaciones; la suite debe verificar que la ruta no existe y seguir comprobando permisos mediante operaciones vigentes.

## What Changes

- Reemplazar la expectativa obsoleta de 403 en `POST /memberships/` por 404.
- Mantener cobertura de denegación de permisos del viewer en endpoints de membresías existentes.
- No cambiar API, permisos de producto ni especificaciones de comportamiento.

## Capabilities

Este cambio solo actualiza cobertura de pruebas; no modifica requisitos de producto (`skip_specs: true`).

## Impact

Solo `tests/access.integration.test.ts` y esta documentación OpenSpec. La verificación usa PostgreSQL desechable aislado.
