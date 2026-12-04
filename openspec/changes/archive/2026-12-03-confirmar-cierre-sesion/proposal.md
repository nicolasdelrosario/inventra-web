# Proposal

## Why

La mutación de cierre de sesión descarta los errores retornados por la API. La interfaz puede enviar a inicio de sesión aunque la petición haya fallado y la sesión siga activa.

## What Changes

- Confirmar la respuesta exitosa antes de limpiar la caché de consultas y continuar a inicio de sesión.
- Avisar del fallo en el espacio actual y permitir reintentar desde el menú de cuenta.

## Capabilities

### Modified Capabilities

- `flujos-cuenta-navegacion`: confirmación y recuperación ante fallo del cierre de sesión.

## Impact

Mutación cliente y menú de cuenta. El endpoint conserva el contrato de cierre y sus cookies.
