# Proposal

## Why

Para investigar el saldo de una posición desde Control de stock, hoy hay que volver al Kardex y reconstruir sus filtros, o pasar por los lotes.

## What Changes

- Enlazar el Kardex de la posición desde Control de stock y desde la vista de lotes de esa posición.
- Mostrar el enlace únicamente cuando se pueda comprobar la posición y la persona pueda leer Kardex.

## Capabilities

### Modified Capabilities

- `kardex-e-historial` permite consultar el historial desde las vistas de existencias.

## Impact

Se reutilizan las consultas y permisos existentes. Los movimientos y las existencias quedan fuera del alcance.
