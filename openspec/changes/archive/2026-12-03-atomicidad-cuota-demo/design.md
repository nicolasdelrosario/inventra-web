# Design

## Decisions

- Reutilizar el bloqueo transaccional por IP anonimizada. Leer los tres eventos vigentes más antiguos bajo el bloqueo, crear el espacio y registrar el evento en la misma transacción. La antigüedad del primer evento determina el `Retry-After` en segundos, redondeado hacia arriba.
- Podar eventos vencidos en la transacción de limpieza existente para liberar los bloqueos de esa poda antes de sembrar. La consulta de cuota filtra por ventana independientemente de la poda.
- Conservar la siembra por los servicios de inventario y compras. Una excepción revierte tanto las filas de la demo como el evento de cuota.
