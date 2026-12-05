## Context

La entrada de un nuevo valor usa estado local fuera de la lista que envía la hoja. La edición envía la lista completa y el servicio bloquea el producto para coordinar cambios con las variantes, pero no comprueba la revisión que recibió la persona al abrir la hoja.

## Decisions

- Usar la misma acción para incorporar el valor con Enter, «Agregar valor» o el envío del formulario. El valor debe verse en la lista si el intento de guardado falla.
- Usar la fecha de actualización de la opción como revisión del nombre y su lista de valores. Comparar la revisión dentro de la transacción bajo el bloqueo del producto y de la opción. Avanzarla como mínimo un milisegundo al guardar.
- Reutilizar el aviso de revisión de catálogo y abrir la sección Opciones en otra pestaña. Mostrar dentro de la hoja un mensaje con los valores no eliminables, sin exponer ninguna información de sus referencias.

## Trade-offs

Las solicitudes anteriores siguen siendo válidas sin revisión. Un guardado directo avanza la revisión aunque repita los datos previos.
