## Why

La hoja de movimientos impide ingresar productos con lotes porque siempre envía el lote vacío. Además, el reparto automático puede tomar unidades ya solicitadas por una partida explícita del mismo movimiento y provocar un rechazo aunque haya saldo en otros lotes.

## What Changes

- Ofrecer lotes de la posición elegida y exigir una selección explícita en entradas de productos con lotes.
- Permitir selección explícita o asignación automática en salidas y transferencias, y quitar las selecciones que quedaron fuera de contexto al cambiar los datos del formulario.
- Conservar el motivo predeterminado del nuevo tipo de movimiento y limpiar almacenes que el tipo ya no usa.
- Descontar las cantidades asignadas explícitamente antes de repartir el saldo automático.
- Fuera de alcance quedan los cambios de esquema, la creación de lotes desde la hoja y la modificación de las reglas FEFO/FIFO existentes.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `ciclo-lotes` incorpora la elección de lotes desde movimientos y aclara cómo se combinan la selección explícita y la asignación automática.
- `operaciones-inventario` verifica el motivo y los almacenes al cambiar el tipo en la hoja de movimientos.

## Impact

- Hoja de movimientos, consulta autenticada de lotes por posición y servicio de asignación de inventario.
- Criterios de aceptación. Una entrada con lote registra saldo y kardex. Cambiar la posición borra el lote anterior. Las líneas automáticas respetan las cantidades asignadas a líneas explícitas en cualquier orden. Consultar otra empresa devuelve una lista vacía.
