# Proposal

## Why

Si la respuesta de una recepción se pierde y luego se retira el lote elegido, el formulario solo ofrece repetir la solicitud con ese lote. La orden puede conservar saldo y tener otro lote disponible.

## What Changes

- Clasificar la falta de un lote de la recepción como conflicto definitivo después de comprobar la clave de idempotencia.
- Reutilizar la recuperación de conflictos para conservar cantidades, actualizar los lotes disponibles y permitir un envío corregido con una clave nueva.

## Capabilities

### Modified Capabilities

- `ordenes-compra` incorpora la recuperación de una recepción cuyo lote indicado ya no está disponible.

## Impact

El cambio afecta el registro transaccional de recepciones y su respuesta de conflicto. Se verifica con un lote retirado entre un envío indeterminado y su reintento.
