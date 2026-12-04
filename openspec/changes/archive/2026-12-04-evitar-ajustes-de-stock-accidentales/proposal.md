# Proposal

## Why

La hoja de ajuste sustituye una cantidad borrada por cero y permite confirmar saldos idénticos. Eso hace posible registrar una baja no intencional o recibir una confirmación aunque no se haya cambiado el saldo.

## What Changes

- Distinguir los campos de cantidad vacíos del cero ingresado y mostrar los errores junto a su campo.
- Habilitar el ajuste solo cuando las cantidades válidas difieran del saldo consultado y mostrar el saldo resultante sin reservar.
- Devolver el saldo de una posición existente sin actualizarla si coinciden ambas cantidades.

## Capabilities

### Modified Capabilities

- `operaciones-inventario` incorpora la captura explícita de cantidades y el manejo de ajustes sin cambios.

## Impact

Hoja de ajuste, validación de cantidades y servicio de stock. Quedan fuera del alcance los cambios en las reglas de reservas, las operaciones de transferencia y la estructura de la base de datos.
