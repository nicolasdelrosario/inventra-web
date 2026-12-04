# Proposal

## Why

El proveedor global consulta `/api/v1/auth/me` en cada carga inicial. En las páginas públicas Chromium recibe un `401` sin que ninguna vista consuma ese contexto global.

## What Changes

- Retirar el contexto de sesión global sin consumidores. Mantener la consulta desde el flujo de invitaciones, que sí la usa.
- Conservar la validación en servidor y el endpoint para sus consumidores explícitos.

## Capabilities

### Modified Capabilities

- `experiencia-global`: consulta de sesión del navegador a demanda.

## Impact

Proveedores de React y tráfico de la interfaz. Se conservan las reglas de autenticación.
