## Context

El servicio valida una recepción bajo el bloqueo de la orden y antes de crear su movimiento. El formulario debe aplicar los saldos actualizados sin perder la oportunidad de revisar lo capturado.

## Decisions

- Construir el formulario a partir de las partidas pendientes y las partidas con cantidades editadas. Conservar una fila con saldo cero si forma parte del borrador.
- Las cantidades que ya no se pueden recibir siguen editables. Mostrar el motivo junto a la partida y bloquear el envío mientras haya una cantidad incompatible con el saldo o la disponibilidad.
- Esperar a que el detalle se actualice después de un conflicto antes de habilitar la edición. Enviar una clave nueva para la corrección y mantener el reintento con la clave original cuando el resultado siga indeterminado.
- Resolver primero la clave de idempotencia. Si una nueva solicitud apunta a una partida histórica sin variante, devolver un conflicto antes de generar el movimiento.

## Risks / Trade-offs

- Una recepción parcial exige retirar explícitamente las cantidades que no se van a recibir. Esto evita omitirlas durante una actualización concurrente.
