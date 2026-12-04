## Why

Una entrega puede repartir una partida entre varios lotes. La API ya permite registrarlos juntos, pero el formulario obliga a repetir la recepción por cada lote.

## What Changes

- Permitir añadir y quitar filas de lote en una partida de la orden.
- Mostrar el total indicado y el saldo pendiente, y avisar antes de enviar si la suma supera el saldo.
- Conservar la distribución completa al reintentar o corregir una recepción.
- Fuera de alcance quedan la creación de lotes desde la orden y los cambios de esquema o contrato de la API.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `ordenes-compra` permite repartir una partida entre lotes en una sola recepción y validar el saldo acumulado en el formulario.

## Impact

- Formulario del detalle de la orden, recuperación en la misma pestaña y pruebas de recepción.
- Criterios de aceptación. Dos cantidades asignadas a lotes distintos se envían juntas y producen una sola entrada con sus partidas. Un reparto que excede el saldo se corrige antes del envío. Un reintento conserva las cantidades, sus lotes y la clave de la solicitud.
