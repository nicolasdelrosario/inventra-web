# Proposal

## Why

Si se confirma una recepción mientras se carga el detalle de la orden, el formulario puede mostrar unidades pendientes junto con las opciones de lote que corresponden a la orden ya completada. El historial también puede incluir una entrega todavía ausente del saldo mostrado.

## What Changes

- Consultar el estado, las partidas, los lotes y el historial del detalle desde la misma vista de los datos de la empresa activa.
- Comprobar que el detalle en curso conserva el saldo, los lotes y las entregas anteriores al registro concurrente, y que la siguiente carga muestra la entrega confirmada y el nuevo saldo.
- Mantener los permisos de consulta existentes. El alcance se limita a la carga del detalle web.

## Capabilities

### Modified Capabilities

- `ordenes-compra` incorpora la consistencia entre el historial, las partidas y las opciones de recepción.

## Impact

Servicio de órdenes de compra, carga del detalle y pruebas de integración de recepciones.
