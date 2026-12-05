## Why

La hoja de Movimientos permite reenviar una entrada, salida o transferencia cuando se pierde la respuesta. Una operación que ya se guardó puede afectar las existencias otra vez y quedar registrada como un movimiento distinto.

## What Changes

- Aceptar una clave de reintento opcional en el registro general de movimientos.
- Devolver el movimiento original al repetir una solicitud confirmada y rechazar la reutilización de la clave con datos distintos.
- Recuperar una solicitud pendiente al volver a la hoja en la misma pestaña y abrir el movimiento confirmado desde ella.
- Conservar la corrección de errores definitivos en el formulario.
- El alcance cubre la API y la hoja de Movimientos. Los ajustes de conteo y las recepciones usan sus flujos propios.

## Capabilities

### New Capabilities

### Modified Capabilities

- `operaciones-inventario` incorpora reintentos seguros para el registro general de movimientos.

## Impact

La API conserva el código `201` y el cuerpo del movimiento. La migración aditiva crea una tabla de solicitudes confirmadas y se aplica antes de desplegar los clientes con el reintento. Los movimientos existentes conservan sus identificadores.
