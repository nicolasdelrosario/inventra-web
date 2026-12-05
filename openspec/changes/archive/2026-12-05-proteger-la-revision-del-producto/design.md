## Context

El guardado del producto bloquea la fila para validar reglas de inventario y actualizar el producto, la variante estándar, las etiquetas, los campos personalizados y la auditoría. Actualmente ese bloqueo permite ejecutar dos formularios anteriores uno después del otro.

## Decisions

- Usar la fecha de actualización del producto como revisión del catálogo. Tras comprobar la empresa y bloquear la fila, compararla con la revisión recibida. Avanzarla como mínimo un milisegundo si cambian los datos del producto o sus etiquetas.
- Mantener la edición independiente de campos personalizados. La hoja envía el valor original de los campos personalizados que modifica. El servicio los comprueba bajo el bloqueo del producto y usa el mismo conflicto cuando un valor editado cambió en otra sesión.
- Mantener la instantánea de la fila al abrir la edición desde el listado o la ficha. Cuando la revisión está desactualizada, la hoja explica el conflicto, conserva lo escrito y permite abrir la ficha guardada en otra pestaña.
- Reutilizar la transacción y los rechazos de catálogo existentes. La API sigue aceptando solicitudes anteriores sin revisión. Cuando se envía una revisión, debe tener el formato ISO con milisegundos.

## Trade-offs

Después de un guardado que cambia el catálogo, las hojas abiertas con una revisión anterior piden revisar la ficha guardada. Las solicitudes anteriores conservan su contrato y avanzan la revisión cuando modifican el catálogo.
