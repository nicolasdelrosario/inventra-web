# Design

## Context

Cada categoría puede guardar una referencia al padre. Los productos conservan su referencia a una categoría por identificador. El listado general de categorías activas también alimenta el formulario de productos.

## Goals

Conservar el alcance por empresa, permitir reparar jerarquías antiguas y cargar cada formulario con las opciones válidas para su categoría.

## Decisions

- Serializar las escrituras de categorías por empresa con un bloqueo transaccional. Validar la cadena de ancestros en la misma transacción y detener el recorrido si encuentra un ciclo.
- Exponer opciones de padre válidas desde una ruta separada. Recorrer categorías que llegan a una raíz, incluyendo ancestros inactivos, y omitir la rama que empieza en la categoría editada. Los padres nuevos deben estar activos.
- Conservar una relación anterior al editar otros campos y ofrecer «Sin categoría padre» para corregir una relación previa que ya no sea elegible. La ruta de opciones conserva aparte el listado activo usado por productos.
- Actualizar las etiquetas solo cuando se proporcionan. Usar una instancia de formulario por fila y conservar el borrador ante un rechazo de guardado.

## Risks / Trade-offs

Los cambios simultáneos de categorías de una empresa esperan a que termine la transacción anterior. Los datos históricos siguen siendo editables y las relaciones inválidas pueden corregirse en la hoja.
