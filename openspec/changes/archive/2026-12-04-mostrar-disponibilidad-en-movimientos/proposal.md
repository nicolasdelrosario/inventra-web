# Proposal

## Why

La hoja de movimientos permite capturar salidas y transferencias sin mostrar qué cantidad admite el almacén de origen. El saldo de un lote por sí solo tampoco indica cuántas unidades se pueden usar cuando existen reservas u otros ítems para la misma posición.

## What Changes

- Mostrar junto a cada cantidad el saldo que admite el ítem de salida o transferencia, descontando las demás cantidades del borrador para la misma posición.
- Considerar el saldo sin reservas, los lotes vigentes para la asignación automática y el saldo del lote seleccionado cuando corresponda.
- Advertir cuando la cantidad exceda el saldo consultado y actualizarlo si el servidor rechaza el movimiento. Ofrecer reintento si falla la consulta.

## Capabilities

### Modified Capabilities

- `operaciones-inventario` incorpora la disponibilidad visible por ítem en la hoja de movimientos.

## Impact

Hoja y consultas de movimientos, con reutilización de la consulta de stock y las opciones de lotes. Quedan fuera del alcance las reglas de asignación y la escritura transaccional de existencias.
