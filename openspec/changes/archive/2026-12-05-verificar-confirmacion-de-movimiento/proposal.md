## Why

Una respuesta inesperada con un identificador válido puede cerrar la recuperación de una entrada, salida o transferencia manual y enlazar a un movimiento distinto.

## What Changes

- Vincular la respuesta de la API con la clave de la solicitud validada y exigir el estado HTTP de creación para mostrar la confirmación.
- Mantener el mismo movimiento pendiente ante una respuesta incierta y recuperar la edición ante un rechazo confirmado.
- Mantener el foco en el reintento mientras se comprueba el resultado y ofrecer una sola acción «Cerrar» en la confirmación.

## Capabilities

### Modified Capabilities

- `operaciones-inventario` verifica la confirmación del registro manual antes de descartar la solicitud pendiente.

## Impact

Cambian la respuesta de la API a solicitudes con clave y su comprobación en la hoja de movimientos. Las solicitudes sin clave conservan su contrato. Se reutiliza el registro transaccional existente.
