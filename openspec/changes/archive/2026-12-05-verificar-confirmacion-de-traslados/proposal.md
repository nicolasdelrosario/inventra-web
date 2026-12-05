## Why

La hoja puede confirmar un traslado con una respuesta ajena al movimiento solicitado. Después de un rechazo también puede mostrar el saldo anterior mientras llega la consulta nueva.

## What Changes

- Correlacionar la respuesta del servicio con la clave del traslado y comprobar el estado y la ubicación del movimiento antes de confirmar.
- Mantener la solicitud pendiente ante respuestas que no permitan comprobar el resultado. Si el servicio confirma el rechazo, conservar las cantidades, consultar el saldo y permitir la corrección.
- Mostrar junto a la cantidad cuándo supera la disponibilidad recién consultada y devolver el foco al cerrar la hoja de ajuste o traslado.

## Capabilities

### New Capabilities

### Modified Capabilities

- `operaciones-inventario` cubre la confirmación inequívoca y la corrección de traslados iniciados desde stock.

## Impact

Afecta a la respuesta de la API de traslados y a la hoja de Control de stock. Las solicitudes antiguas sin clave siguen usando la respuesta documentada con la ubicación del movimiento.
