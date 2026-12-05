## Why

El selector de órdenes de compra muestra referencias activas, pero el servidor admite productos o variantes desactivados al guardar y al registrar el envío. También se puede enviar un borrador histórico que carece de variante y cuya recepción luego queda bloqueada.

## What Changes

- Exigir productos y variantes activos de la empresa al crear, editar o registrar el envío de un borrador.
- Identificar las partidas afectadas en el detalle y permitir corregirlas mediante el selector existente.
- Mantener disponible la recepción de las órdenes ya enviadas que contengan referencias desactivadas.

## Capabilities

### Modified Capabilities

- `ordenes-compra` aplica la elegibilidad del catálogo a las mutaciones del borrador.

## Impact

Servicio transaccional, detalle y formulario de órdenes. La recepción y el esquema de datos quedan fuera del alcance.
