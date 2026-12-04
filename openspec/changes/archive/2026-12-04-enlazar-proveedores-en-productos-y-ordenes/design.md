# Design

## Context

La orden y la relación con un producto ya conservan el identificador del proveedor y consultan su nombre dentro de la empresa activa. La ficha valida `READ_SUPPLIER` y el alcance del identificador en el servidor.

## Decisions

- Compartir el enlace de lectura a la ficha y construir su destino a partir del identificador de la relación.
- En la orden, verificar que el usuario puede leer proveedores y que la consulta resolvió el nombre. La sección de proveedores del producto ya requiere el permiso de lectura.
- Añadir el enlace en la ficha de la orden, donde se puede activar independientemente de la navegación a la orden desde el listado.
