## Context

Un ajuste físico genera un movimiento y uno de reservas puede generar solo un evento de auditoría. El saldo de la posición puede seguir cambiando después del ajuste.

## Decisions

- Guardar una huella de la solicitud confirmada dentro de la misma transacción que modifica el inventario. La respuesta para una solicitud con clave confirma la operación original.
- Guardar la solicitud pendiente por cuenta y empresa en la pestaña. Reutilizar el almacenamiento de solicitudes pendientes de traslado.
- Mantener la posición y las cantidades solicitadas a la vista. Ante un rechazo confirmado, recuperar la edición y consultar de nuevo el saldo.

## Risks / Trade-offs

- El despliegue requiere la migración aditiva. Cuando el navegador bloquea su almacenamiento de sesión, la recuperación queda asociada a la hoja abierta.
