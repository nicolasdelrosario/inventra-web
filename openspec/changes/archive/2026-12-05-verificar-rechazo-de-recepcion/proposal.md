## Why

Una respuesta `409` sin vínculo con el intento puede reabrir la edición de una recepción ya guardada. Confirmarla otra vez con una clave nueva añade las unidades por segunda vez.

## What Changes

- Identificar la orden y la clave de los intentos validados que usan un UUID.
- Mantener el intento pendiente si la respuesta no permite confirmar el resultado. Recuperar las cantidades, los lotes y la edición ante un rechazo verificable.
- Mantener enfocado el botón mientras se comprueba la recepción.

## Capabilities

### Modified Capabilities

- `ordenes-compra` comprueba el origen de los rechazos de recepción antes de habilitar la edición.

## Impact

Cambia el contrato de confirmación que usa la interfaz. Los clientes que usan claves de texto mantienen el formato de solicitud y el resultado existente. Se reutiliza el registro transaccional de recepciones.
