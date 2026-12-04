## Decisions

- Ajustes y movimientos toman el bloqueo de demo y de producto antes del bloqueo de stock. Los ajustes de reserva sin cambio físico conservan su comportamiento al alcanzar la cuota de movimientos de una demo.
- Un ajuste de interfaz envía el saldo físico y reservado que vio la persona. La transacción verifica esos valores bajo el bloqueo de stock antes de aplicar la diferencia. Las integraciones que omiten esa referencia mantienen el contrato existente.
- La consulta de saldo requiere permiso de lectura de stock y valida producto, variante y almacén en la empresa activa. Para una posición con lotes, la disponibilidad de transferencia es el menor saldo entre unidades físicas sin reservar y unidades en lotes elegibles. Se comparte con movimientos el criterio de vigencia al inicio del día en Lima.
- Los formularios anuncian errores en la hoja abierta. Si cambia el saldo de un ajuste, se ofrece cargar el nuevo desde la misma hoja.
