# Proposal

## Why

Un almacén sin operaciones puede eliminarse mientras alguien prepara una entrada o un traslado. El servidor rechaza el registro, pero el aviso genérico no identifica el campo y el formulario puede conservar una selección que ya no se puede utilizar.

## What Changes

- Identificar si falta el almacén origen o el destino dentro de la transacción de movimiento.
- Mostrar el aviso junto al selector correspondiente en Movimientos y Transferir stock, conservar el borrador y enfocar el control tras un rechazo confirmado.
- Impedir reenviar una selección que ya se sabe que no está disponible. La corrección de la ubicación permite registrar el borrador con una nueva solicitud.

## Capabilities

### New Capabilities

### Modified Capabilities

- `operaciones-inventario`: recuperación de movimientos y traslados cuando un almacén ya no está disponible.

## Impact

Afecta al servicio compartido de movimientos y a las hojas de Movimientos y Control de stock. Las reglas de saldo, lotes, Kardex, órdenes de compra y confirmación de solicitudes pendientes conservan su alcance.
