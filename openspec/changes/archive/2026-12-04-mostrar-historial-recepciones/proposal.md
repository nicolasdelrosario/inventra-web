## Why

El detalle de la orden muestra el total recibido por partida. Para comprobar una entrega parcial o repartida entre lotes, hace falta identificar su registro y su movimiento de inventario.

## What Changes

- Mostrar un historial paginado de recepciones confirmadas con fecha, partidas y cantidades.
- Mostrar los lotes y el enlace al movimiento de cada recepción según los permisos de lectura.
- Verificar la consulta en la empresa activa y comprobar que un reintento confirmado conserva una sola entrada en el historial.

## Capabilities

### Modified Capabilities

- `ordenes-compra` ofrece un historial de las entregas registradas en el detalle de la orden.

## Impact

Se amplía la consulta y la interfaz de detalle de la orden. El historial se basa en los registros que genera la recepción de inventario.
