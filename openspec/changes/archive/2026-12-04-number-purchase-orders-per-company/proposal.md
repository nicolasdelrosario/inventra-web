## Why

Los números de 39 caracteres dificultan comunicar, distinguir y buscar una orden. En una pantalla de 320 px, el número ocupa tres líneas en el detalle.

## What Changes

- Asignar a cada orden nueva un número correlativo por empresa, como `PO-000001`.
- Mostrar ese número en el listado y el detalle, y admitir búsquedas como `PO-1` y `PO 1`.
- Conservar la consulta de las órdenes anteriores por su número original y la trazabilidad de sus movimientos.
- El alcance incluye la generación y la búsqueda de números de orden. El número se asigna al crear el borrador.

## Capabilities

### New Capabilities

### Modified Capabilities

- `ordenes-compra` define la numeración por empresa y la búsqueda abreviada.

## Impact

La API continúa devolviendo el número en el campo `number`. Se requiere una migración aditiva antes de desplegar el servicio. Las rutas identifican las órdenes mediante su UUID.
