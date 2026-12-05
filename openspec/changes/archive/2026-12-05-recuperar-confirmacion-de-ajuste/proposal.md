## Why

Si la respuesta de un ajuste se pierde después de guardarlo, la hoja muestra el cambio en el saldo como si la operación se hubiera rechazado. La persona no puede confirmar el resultado del intento original.

## What Changes

- Confirmar los ajustes con una clave por empresa y usuario, incluida la modificación de reservas sin movimiento.
- Conservar la solicitud pendiente en la pestaña y permitir confirmarla al volver a abrir Ajustar stock.
- Mantener las reglas de saldo de referencia, los permisos y el contrato de los clientes que ajustan sin clave.

## Capabilities

### Modified Capabilities

- `operaciones-inventario` incorpora la confirmación recuperable de ajustes.

## Impact

Se añade una tabla de confirmaciones mediante una migración aditiva. La hoja y la API distinguirán los resultados confirmados de las respuestas incompletas.
