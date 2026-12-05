# Proposal

## Why

Una coincidencia exacta por SKU lleva al producto, pero obliga a volver a localizar la variante. Una salida o transferencia sin origen también puede abrir una búsqueda global que no comprueba el saldo de ese almacén.

## What Changes

- Identificar la variante elegible cuando el SKU coincide exactamente y permitir elegir producto y variante juntos en el selector de movimientos.
- Mantener la selección manual para búsquedas parciales o ambiguas y permitir modificar la variante después de seleccionar el producto.
- Habilitar la búsqueda de una salida o transferencia al elegir el almacén origen y mantener el término cuando haga falta reintentar una consulta.

## Capabilities

### Modified Capabilities

- `operaciones-inventario` actualiza la búsqueda de catálogo de los movimientos.

## Impact

Consulta de opciones de catálogo y hoja de movimiento. El alcance excluye los formularios de reportes, los ajustes de conteo y las modificaciones de existencias, lotes, kardex o reglas de valoración.
