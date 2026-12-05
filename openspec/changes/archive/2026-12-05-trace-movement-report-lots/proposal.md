## Why

Una transferencia o entrada puede registrar varias partidas de la misma variante. El reporte omite el lote y el detalle del movimiento presenta el nombre de variante sin el SKU. Esto dificulta reconocer la partida que corresponde a cada fila.

## What Changes

- Mostrar el número de lote junto al almacén en el reporte de movimientos y añadirlo al final de su CSV.
- Enlazar al Kardex filtrado por movimiento y lote desde cada fila para quien tenga permiso de lectura de Kardex.
- Mostrar el SKU de variante junto a la variante en la tabla y exportación de partidas del movimiento.

## Capabilities

### New Capabilities

### Modified Capabilities

- `dashboard-y-reportes` identifica el lote registrado en la posición de cada fila y enlaza a su historial autorizado.
- `operaciones-inventario` identifica las variantes de las partidas por nombre y SKU.

## Impact

Afecta la lectura y exportación de reportes de movimientos y del detalle de partidas. El alcance usa las relaciones registradas y la autorización vigente.
