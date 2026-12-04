# Proposal

## Why

Al abrir un enlace de stock ordenado por saldo transferible, los controles pierden la dirección guardada que usa la consulta. El menú de ordenación también muestra el identificador técnico de la columna.

## What Changes

- Restaurar la ordenación por saldo transferible y su dirección al abrir o recargar el enlace.
- Mostrar «Transferible» en los controles de la tabla.

## Capabilities

### Modified Capabilities

- `operaciones-inventario` requiere que los controles de stock reflejen la ordenación por saldo transferible que aplica la consulta.

## Impact

El cambio se limita a la definición de la columna Transferible. La verificación cubre el control activo, la paginación y el orden de las filas exportadas.
