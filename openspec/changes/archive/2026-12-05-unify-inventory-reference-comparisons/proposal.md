## Why

La base de datos reconoce un UUID válido aunque cambie su uso de mayúsculas, pero algunos cálculos y reintentos de movimientos y recepciones comparan los textos tal como llegan. Una referencia a la misma fila puede quedar repartida entre dos grupos o provocar un rechazo incorrecto.

## What Changes

- Usar una representación común de los UUID de inventario al acumular partidas y asignar lotes.
- Confirmar reintentos con los mismos UUID aunque cambie su escritura y conservar el reintento exacto de solicitudes guardadas antes del cambio.
- Verificar que la capacidad, las cantidades pendientes, el aislamiento por empresa y la atomicidad siguen aplicándose.

## Capabilities

### New Capabilities

### Modified Capabilities

- `ciclo-lotes` mantiene el lote explícito al combinarlo con una asignación automática.
- `operaciones-inventario` agrupa las partidas por posición y aplica la misma identidad a los reintentos de movimientos.
- `ordenes-compra` acumula y compara recepciones por los UUID de la orden, sus partidas y sus lotes.

## Impact

Afecta los servicios de movimientos y recepciones y sus pruebas de integración. El alcance se limita a la comparación de UUID válidos.
