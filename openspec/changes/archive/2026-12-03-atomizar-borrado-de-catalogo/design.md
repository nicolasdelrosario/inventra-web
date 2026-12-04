## Context

Las claves foráneas protegen el inventario y el historial. Cada petición previa iniciaba su propia transacción y una selección podía quedar a medio borrar.

## Decisions

- Añadir rutas de borrado de selección con los permisos de borrado existentes y un límite de 100 identificadores, igual al tamaño máximo de la vista.
- Bloquear los registros seleccionados en orden de identificador, comprobar su pertenencia a la empresa activa y ejecutar un único borrado por selección.
- Conservar la auditoría de productos por registro dentro de la misma transacción y presentar los conflictos de referencia como respuesta `409`.
- Mantener visible el mensaje en el diálogo mientras la persona decide si cancela o modifica la selección.

## Risks / Trade-offs

- Los identificadores ausentes o ajenos se rechazan con el mismo mensaje. Esto evita aplicar una selección desactualizada o revelar datos de otra empresa.
