# Proposal

## Why

Al cambiar una entrada a salida o transferencia, sus partidas conservan el costo de entrada oculto. La API también admite un almacén ajeno al tipo de operación, que queda registrado pese a no intervenir en el saldo.

## What Changes

- Validar los almacenes por tipo de movimiento antes de escribir existencias, lotes, partidas o kardex. La API rechazará el almacén adicional en entradas y salidas.
- Mostrar errores individuales en los campos de almacén, enfocar el primero que requiere corrección y deshabilitar el almacén elegido en el selector opuesto de una transferencia.
- Descartar los costos de entrada del borrador al cambiar a salida o transferencia. Los costos válidos de entradas se siguen registrando en céntimos.

## Capabilities

### Modified Capabilities

- `operaciones-inventario` amplía la coherencia de los datos por tipo al formulario y al registro transaccional.

## Impact

Formulario de movimientos, esquema de creación y servicio transaccional. Quedan fuera del alcance las reglas de valorización, los motivos disponibles y las operaciones ya registradas.
