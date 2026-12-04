# Design

## Decisiones

- Usar la entidad `stock` para auditar cambios efectivos de la cantidad reservada. Limitar las instantáneas a identificadores validados y cantidades numéricas.
- Guardar el evento después de actualizar el stock y dentro de la misma transacción. Si también cambia la cantidad física, conservar el evento de movimiento existente. Un fallo de auditoría revierte ambos cambios.
- Mostrar la reserva anterior y posterior en la lista y enlazar la posición por su identificador exacto cuando siga disponible y el rol pueda consultarla. La vista de stock indica el alcance y permite volver al listado general.
- Ampliar la restricción de entidades en una transacción sin modificar filas existentes. Aplicar la migración antes de activar los nuevos escritores y coordinar la salida de lectores previos que no reconocen la entidad.
