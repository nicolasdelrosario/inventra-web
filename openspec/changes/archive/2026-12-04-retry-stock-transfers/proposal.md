## Why

Si se pierde la respuesta después de guardar un traslado, reenviar el formulario vuelve a descontar y acreditar las existencias. El operador necesita confirmar el traslado original con seguridad.

## What Changes

- Aceptar una clave de reintento opcional en la API de transferencias de stock.
- Recuperar el movimiento inicial al repetir la misma solicitud, incluso con envíos concurrentes o con el saldo de origen ya consumido.
- Recuperar los datos de la solicitud en la misma pestaña y permitir reenviarla sin duplicar sus efectos.
- Limitar el cambio a la hoja de stock y su endpoint. La hoja general de movimientos queda fuera del alcance.

## Capabilities

### New Capabilities

### Modified Capabilities

- `operaciones-inventario` incorpora la recuperación segura de transferencias de stock.

## Impact

Afecta el formulario de stock, la API de transferencias y el servicio que registra movimientos. Los clientes existentes pueden seguir usando el cuerpo anterior y reciben el mismo código de éxito.
