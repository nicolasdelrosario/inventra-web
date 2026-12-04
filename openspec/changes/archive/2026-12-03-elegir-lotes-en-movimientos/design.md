## Context

El servicio ya valida el ámbito del lote y exige uno para las entradas cuando el producto lo requiere. En salidas y transferencias, la asignación automática solo descuenta los fragmentos asignados automáticamente a partidas previas.

## Goals / Non-Goals

Hacer accesibles ambos modos de selección desde la hoja. Un lote nuevo se registra desde la gestión de lotes.

## Decisions

- Consultar las opciones de una sola posición con el permiso de lectura de lotes. Incluir lotes vacíos en entradas y limitar salidas y transferencias a lotes con saldo. Marcar los vencidos para que puedan identificarse al elegirlos explícitamente.
- Borrar el lote cuando cambian el producto, la variante o el almacén relevante. La selección automática sigue usando los lotes vigentes.
- Usar el ancho disponible en móvil y un ancho acotado en escritorio para dar espacio a nombres de variantes, lotes y sus saldos.
- Antes de calcular fragmentos automáticos, descontar las cantidades de todos los lotes explícitos de esa operación. Conservar el orden de ejecución de las partidas y las validaciones del saldo total dentro de la transacción.

## Risks / Trade-offs

Las cantidades mostradas son saldos del lote al momento de consultarlo. El servidor conserva la validación de reservas y confirma el nuevo saldo al registrar el movimiento.
