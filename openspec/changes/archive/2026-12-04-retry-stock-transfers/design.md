## Context

El registro de un traslado ya actualiza el movimiento, las existencias, los lotes y el kardex en una transacción. La hoja recibe el identificador del movimiento al obtener la respuesta.

## Goals / Non-Goals

- Confirmar un traslado incierto mediante el reenvío del mismo cuerpo y la misma clave.
- Mantener las validaciones habituales para transferencias nuevas y la autorización para todos los envíos.
- La recuperación se limita a la pestaña que inició la transferencia.

## Decisions

- Derivar el ID del movimiento de la empresa, la persona y una clave UUID. Usar un bloqueo transaccional por ID antes de buscar el registro o crear el movimiento.
- Comparar los almacenes, el producto, la variante y la cantidad agregada de las partidas al recuperar el movimiento. La cantidad puede distribuirse entre lotes.
- Guardar la solicitud mientras esté pendiente en la sesión de la pestaña, con ámbito de empresa y persona. Borrar la solicitud al confirmarla o recibir un rechazo definitivo.

## Risks / Trade-offs

- Si el navegador bloquea el almacenamiento, la recuperación se limita a la hoja abierta.
- Los clientes que omiten la clave mantienen el comportamiento previo. Pueden enviar la clave para solicitar deduplicación.
