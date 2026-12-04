## Why

Eliminar un almacén sin movimientos, stock ni lotes puede borrar el destino de una orden de compra ya guardada. Una orden que perdió ese destino tampoco puede recibir mercadería, aunque hoy puede pasar de borrador a enviada.

## What Changes

- Rechazar la baja completa de almacenes si alguno es destino de una orden de compra.
- Coordinar la asignación de destino y la baja cuando coinciden en el tiempo.
- Pedir un destino antes de enviar un borrador histórico sin almacén. Explicar en el detalle cuándo una orden enviada carece del destino necesario para recibir.

## Capabilities

### Modified Capabilities

- `operaciones-inventario` protege los vínculos de órdenes al eliminar almacenes.
- `ordenes-compra` exige una referencia de destino válida al enviar y explica cómo resolver los borradores históricos sin almacén.

## Impact

Se usan las transacciones y el diálogo de eliminación existentes. No se cambian el esquema ni los datos guardados.
