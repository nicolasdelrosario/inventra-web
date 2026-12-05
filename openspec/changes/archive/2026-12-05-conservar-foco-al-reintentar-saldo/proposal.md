## Why

Al reintentar una consulta de saldo desde una hoja de inventario, el botón temporal puede desaparecer y dejar el foco fuera de la zona de saldo. Una reconsulta sobre datos guardados también puede conservar el mensaje de fallo durante la carga.

## What Changes

- Mantener el foco en el estado del saldo mientras se reintenta la consulta.
- Mostrar la carga y el nuevo resultado sin perder las cantidades ingresadas.

## Capabilities

### Modified Capabilities

- `operaciones-inventario` cubre la recuperación por teclado del saldo en ajustes, traslados y movimientos.

## Impact

Estados de consulta de saldo y controles de reintento en las hojas de inventario.
