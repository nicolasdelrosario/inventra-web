## Why

El alta propone un máximo de cero y el servidor rechaza ese valor. El servidor acepta un máximo positivo por debajo del mínimo, aunque los dos campos se presentan como niveles de stock del producto.

## What Changes

- Aceptar cero para dejar el máximo sin configurar y exigir que un máximo positivo sea igual o mayor que el mínimo.
- Explicar el alcance del saldo físico y el significado de cero junto a los campos y en la ficha.
- Mostrar el error de rango en el máximo y conservar los valores para corregirlos.

## Capabilities

### Modified Capabilities

- `operaciones-inventario` define el significado de cero y la relación entre los umbrales de un producto.

## Impact

Alta y edición de productos, API y ficha. El cambio conserva el valor numérico existente y no requiere migrar datos. Los movimientos y las reglas de detección de alertas quedan fuera del alcance.
