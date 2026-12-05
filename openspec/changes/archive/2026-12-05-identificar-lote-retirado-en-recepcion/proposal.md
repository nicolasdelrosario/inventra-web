## Why

Al recuperar una recepción rechazada, el selector borra el valor visible del lote si deja de estar entre las opciones. Esto dificulta entender qué selección necesita corregirse.

## What Changes

- Mostrar el nombre guardado del lote anterior cuando deja de estar disponible.
- Marcar la fila afectada, conservar las cantidades y bloquear el nuevo envío de una cantidad asociada a ese lote hasta corregirla.
- Habilitar la edición al recibir el detalle actualizado tras un rechazo confirmado.

## Capabilities

### Modified Capabilities

- `ordenes-compra` extiende la corrección de recepciones con lotes retirados.

## Impact

Detalle de órdenes enviadas y recuperación de su formulario de recepción.
