# Proposal

## Why

El mínimo global puede darse por cubierto por filas cuyo almacén es ajeno o cuya variante no pertenece al producto. La ficha y los reportes por posición ya excluyen esas filas, así que pueden mostrar menos existencias que el cálculo de stock bajo.

## What Changes

- Usar las mismas referencias válidas de producto, variante y almacén para el saldo de stock bajo, el Resumen y las alertas.
- Alinear el listado abierto «por producto» con ese mismo saldo y explicar la cantidad física y el mínimo global en el reporte.
- Mostrar el SKU junto al producto en móvil para que los dos valores se puedan comparar en la misma fila.
- Verificar las cifras con posiciones históricas inconsistentes, saldos reservados y existencias en almacenes inactivos.

## Capabilities

### Modified Capabilities

- `dashboard-y-reportes` cubre la coherencia del saldo mostrado y su navegación de respaldo.
- `alertas-inventario` acota el cálculo de stock bajo a las posiciones válidas.

## Impact

El cambio afecta las consultas de stock bajo y la navegación a existencias por producto. Las reglas de vencimiento, ajustes, valoración y persistencia de inventario mantienen su alcance actual.
