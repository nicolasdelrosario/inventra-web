## Context

Las bajas individuales ya bloquean la empresa y validan al actor. Los cambios de membresía tienen auditoría y operan por empresa.

## Decisions

- Reutilizar el bloqueo de empresa y la comprobación de permisos para toda la selección. Contar cuántos administradores activos de cuentas activas quedarían después de la baja.
- Registrar una baja de auditoría por membresía eliminada en la misma transacción.
- Reutilizar «Actualizar lista» para los registros ausentes. Mostrar la acción de baja a los roles autorizados y explicar que la cuenta conserva sus demás membresías.

## Risks / Trade-offs

- Una baja válida revoca el acceso a la empresa, incluso si la persona conserva una pestaña abierta.
