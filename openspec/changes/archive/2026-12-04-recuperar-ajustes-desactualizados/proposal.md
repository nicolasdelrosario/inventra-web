# Proposal

## Why

Al cambiar el saldo mientras se prepara un ajuste, la hoja permite cargar el nuevo valor, pero reemplaza las cantidades del borrador. Repetir la captura también puede restaurar por error una reserva que otra persona modificó.

## What Changes

- Identificar el conflicto de saldo en la API y mostrar el saldo actualizado dentro de la hoja.
- Permitir mantener los valores editados y adoptar el saldo actual para los campos que quedaron intactos.
- Mantener la opción de descartar la edición y cargar todas las cantidades actuales.

## Capabilities

### Modified Capabilities

- `operaciones-inventario` articula la recuperación de un ajuste rechazado por saldo desactualizado.

## Impact

Servicio de ajustes, consulta de saldo y formulario de stock. El alcance excluye cambios en reglas de reservas, lotes, kardex y permisos.
