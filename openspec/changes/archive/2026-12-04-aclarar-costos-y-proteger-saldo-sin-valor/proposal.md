## Why

Una transferencia puede trasladar un importe positivo aunque su costo unitario redondeado sea cero. La validación actual permite incorporarlo a un saldo sin valoración. El mensaje de rechazo también atribuye a historial antiguo los saldos que sí tienen secuencia.

## What Changes

- Comprobar el importe exacto cuando se traslada valor y conservar los saldos ante un conflicto.
- Identificar el producto y la variante afectados por un saldo secuenciado sin valoración y permitir recuperar el borrador de recepción.
- Mostrar el costo de catálogo de la variante seleccionada como opción explícita en la hoja de entrada.

## Capabilities

### Modified Capabilities

- `kardex-e-historial` protege el saldo al trasladar un importe positivo con costo unitario redondeado a cero.
- `operaciones-inventario` ofrece la referencia de costo de catálogo en las entradas manuales.
- `ordenes-compra` conserva el borrador ante el conflicto por un saldo sin valoración.

## Impact

Quedan fuera los cambios de política contable, la conciliación de saldos y las migraciones. La validación se aplica en la transacción existente de cada operación.
