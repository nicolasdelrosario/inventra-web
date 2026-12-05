# Proposal

## Why

Control de stock ofrece un ajuste directo para posiciones con lotes, aunque el servicio exige corregirlas mediante movimientos.

## What Changes

- Mostrar «Ajustar» por posición únicamente para productos sin seguimiento por lotes y con permiso de ajuste.
- Conservar el acceso a las demás acciones autorizadas y omitir el menú cuando ninguna acción esté disponible.

## Capabilities

### New Capabilities

### Modified Capabilities

- `operaciones-inventario` incorpora la elegibilidad del ajuste directo desde una fila de stock.

## Impact

El alcance se limita al menú por fila y sus pruebas. Las reglas del servidor y el ajuste desde la barra de herramientas quedan fuera de alcance.
