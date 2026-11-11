## Why

La especificación exige lote explícito, pero los movimientos de salida/transferencia deben poder consumir lotes en orden predecible. Se aprueba asignación automática visible en interfaz y calculada transaccionalmente en el servidor.

## What Changes

- Usar FEFO para lotes con vencimiento y FIFO para lotes sin vencimiento; excluir vencidos de asignación automática.
- Dividir una línea entre varios lotes en orden si el primero no alcanza; conservar cada asignación en su propia partida/Kardex.
- Aplicar únicamente a salidas y transferencias sin lote explícito; mantener la identificación explícita para entradas y la selección explícita existente.
- Bloquear saldos de stock/lote en orden estable y ejecutar selección, movimiento, transferencia y Kardex dentro de la misma transacción.
- Mostrar en el formulario que el lote se asignará automáticamente; si no hay saldo suficiente en lotes elegibles, rechazar sin cambios.

## Capabilities

### New Capabilities
- Ninguna.

### Modified Capabilities
- `ciclo-lotes`: posible cambio condicional al requisito de identificación explícita; no reemplazar ni debilitar la prohibición vigente en esta propuesta.

## Impact

Impacta servicio transaccional de movimientos, partidas/Kardex y mensaje del formulario de movimientos. Sin cambios de esquema.
