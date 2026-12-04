# Design

## Context

Las variantes y otros listados ya ofrecen una ruta de baja colectiva y un diálogo con error persistente. Las opciones y los vínculos con proveedores envían varias solicitudes desde la misma confirmación.

## Decisions

- Adoptar las rutas colectivas con la validación de identificadores existente. Las rutas de un registro reutilizan sus servicios transaccionales.
- Validar el alcance de la selección y de sus productos. Para opciones, bloquear en orden los productos, las opciones y sus valores. Comprobar las referencias antes de aplicar la baja y proteger también los valores que se retiran al editar una opción.
- Confirmar éxito después de una respuesta exitosa y dejar disponible la selección ante un rechazo. La baja de proveedores afecta al vínculo, conservando el proveedor y sus órdenes.
