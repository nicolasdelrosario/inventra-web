# Proposal

## Why

El Kardex consulta la referencia del movimiento, pero la tabla no la muestra ni permite abrir el detalle. El detalle tampoco enlaza sus asientos y el filtro por movimiento se omite en los modos de filtros avanzados.

## What Changes

- Mostrar la referencia del movimiento en la tabla y en su CSV. Permitir buscar por referencia y ordenar por referencia o número de lote.
- Enlazar el asiento al detalle del movimiento y el detalle a su historial, respetando los permisos de destino.
- Aplicar el filtro por identificador de movimiento en todos los modos de consulta y exportación, junto con cualquier filtro por lote.

## Capabilities

### Modified Capabilities

- `kardex-e-historial` incorpora navegación y filtros por movimiento.

## Impact

Consulta, tabla y CSV de Kardex y cabecera del detalle de movimientos. Quedan fuera del alcance las reglas de saldo, valorización y permisos.
