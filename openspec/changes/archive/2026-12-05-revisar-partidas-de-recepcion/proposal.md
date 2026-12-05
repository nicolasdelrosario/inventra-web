## Why

Al recuperar una recepción rechazada, una partida completada en paralelo desaparece del formulario y una partida sin lotes disponibles oculta su cantidad. Esto permite enviar solo parte de lo capturado sin que la persona haya decidido retirar esas cantidades.

## What Changes

- Mantener visibles las cantidades recuperadas y explicar qué partidas requieren corrección antes de registrar la recepción.
- Actualizar los saldos y lotes al recibir un conflicto. Permitir elegir un lote disponible o retirar explícitamente una cantidad de esta recepción.
- Clasificar una partida histórica sin variante como un conflicto definitivo para que las otras partidas puedan corregirse y enviarse.

## Capabilities

### New Capabilities

### Modified Capabilities

- `ordenes-compra` cubre la corrección de cantidades recuperadas ante cambios de saldo y catálogo.

## Impact

Afecta al formulario de recepción y al rechazo de partidas históricas de su servicio. El alcance comprende correcciones antes de registrar una recepción. Las reglas de autorización, el almacenamiento de solicitudes indeterminadas y la estructura de inventario se rigen por sus especificaciones actuales.
