## Why

El listado y sus exportaciones calculan la disponibilidad restando reservas, aunque algunos lotes podrían estar vencidos. La hoja de transferencia aplica además el límite de los lotes vigentes.

## What Changes

- Mostrar el saldo transferible calculado por el servidor en el listado y en todas las exportaciones de esta tabla.
- Aplicar el orden solicitado por saldo transferible, SKU o variante antes de paginar.
- Explicar el saldo transferible junto a la tabla y mantener la cantidad física y las reservas visibles.
- Fuera de alcance quedan los cambios de valoración, las reglas de selección explícita de lotes y los reportes distintos del listado de stock.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `operaciones-inventario` exige coherencia entre el saldo transferible de la tabla, su CSV y la hoja de transferencia.

## Impact

- Listado de stock, consulta de saldo y exportaciones de la tabla.
- Criterios de aceptación. Una posición con reservas o lotes vencidos muestra el mismo límite en tabla, hoja y CSV. Ordenar el listado usa el valor mostrado antes de aplicar el límite de página.
