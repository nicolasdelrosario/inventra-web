# Proposal

## Why

Una fila histórica con referencias inválidas aparece con guiones y sigue ofreciendo acciones que el servidor rechaza.

## What Changes

- Identificar las posiciones cuyas referencias requieren revisión y conservar su saldo para el diagnóstico.
- Omitir el menú de operaciones cuando el producto, la variante o el almacén no se pueden comprobar.

## Capabilities

### Modified Capabilities

- `operaciones-inventario` identifica las posiciones de stock pendientes de revisión.

## Impact

Se modifica la presentación de Control de stock. Las consultas, los permisos y la persistencia mantienen sus reglas.
