# Proposal

## Why

El detalle carga todos los productos y lotes de la empresa para filtrar las partidas de un solo movimiento. El orden de algunas columnas sigue los identificadores internos y un guion oculta los costos de cero.

## What Changes

- Mostrar opciones de producto y lote presentes en el movimiento completo e identificar las opciones que pueden compartir nombre o número con el SKU.
- Ordenar por el nombre del producto o el número de lote visibles y aplicar el mismo orden en la exportación de todos los resultados.
- Mostrar un costo de cero en soles y mantener el guion cuando no hay importe registrado.

## Capabilities

### Modified Capabilities

- `operaciones-inventario` incorpora los criterios de lectura de las partidas.

## Impact

Detalle de movimientos, servicio de lectura de partidas y orden de su exportación. El alcance excluye la escritura de inventario, el esquema de base de datos y el formato CSV.
