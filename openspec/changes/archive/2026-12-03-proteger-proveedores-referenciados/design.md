## Context

Las órdenes bloquean el borrado de su proveedor con una referencia de PostgreSQL. Los vínculos de proveedores con productos se borrarían en cascada. El formulario de órdenes ofrece proveedores activos, pero el servicio no comprueba ese estado.

## Goals / Non-Goals

Proteger el catálogo y mantener coherencia entre la desactivación y las operaciones nuevas. La desactivación usa el campo existente y las recepciones continúan con las reglas de inventario vigentes.

## Decisions

- Bloquear los proveedores seleccionados en orden por ID antes de revisar referencias y borrar. La comprobación cubre todos los vínculos a esos identificadores para impedir borrados en cascada.
- Reusar el diálogo compartido de eliminación en la barra de selección y mostrar el conflicto dentro de la confirmación con la selección intacta.
- Leer el estado del proveedor bajo bloqueo compartido dentro de la transacción que guarda o envía un borrador. La desactivación queda ordenada con esas operaciones.
- Si el proveedor de un borrador está inactivo, pedir un reemplazo de forma explícita y explicar la condición al enviar. Las órdenes ya enviadas conservan el proveedor y su recepción.

## Risks / Trade-offs

Una selección mixta se conserva completa si contiene un proveedor protegido. El usuario puede desactivar ese proveedor y volver a seleccionar los que quiera borrar.
