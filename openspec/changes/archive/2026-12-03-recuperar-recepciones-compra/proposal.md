# Proposal

## Why

El formulario bloquea cualquier recepción rechazada y pierde su clave de reintento al recargar. Los lotes ajenos a las partidas pendientes también se consultan y el borrador nuevo deja el mismo formulario disponible después de guardarse.

## What Changes

- Permitir corregir una primera solicitud rechazada por validación y conservar los valores ingresados.
- Conservar en la pestaña la solicitud exacta de una recepción pendiente de confirmación y reutilizarla incluso después de recargar una orden completada.
- Asignar una referencia distinta a cada movimiento de recepción parcial y conservar el número de orden que permite encontrarlo.
- Mostrar únicamente lotes del almacén de destino para partidas pendientes y explicar cuando hace falta registrar uno.
- Presentar errores de borrador en el formulario y abrir la orden guardada al crearla.

## Capabilities

### New Capabilities

### Modified Capabilities

- `ordenes-compra` incorpora recuperación de recepciones, disponibilidad de lotes y continuidad del formulario de borrador.

## Impact

Se modifican la consulta de lotes, el registro transaccional de recepción y los formularios de órdenes. Las comprobaciones de lote y variante se centralizan en el servicio existente de movimientos. Las pruebas cubren permisos, recepción única, rechazo, reintento y recarga. Se mantiene el esquema de datos existente.
