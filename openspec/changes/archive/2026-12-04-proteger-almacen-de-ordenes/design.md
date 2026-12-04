## Decisions

- Bloquear los almacenes seleccionados y comprobar si tienen órdenes antes de borrar la selección. La comprobación solo devuelve si existe una referencia a un almacén de la selección autorizada.
- Al guardar o enviar un borrador, mantener un bloqueo de referencia sobre el almacén durante la transacción. Si se guardó primero la referencia, la baja se rechaza. Si la baja se completó primero, el borrador conserva su estado y se informa que el destino no está disponible.
- Mostrar la causa junto al envío de un borrador sin destino y conservar su edición. En órdenes enviadas o parciales, seguir permitiendo confirmar una solicitud de recepción pendiente para que se pueda consultar su resultado idempotente. Al intentar una recepción sin destino ni resultado previo, devolver un conflicto definitivo.
