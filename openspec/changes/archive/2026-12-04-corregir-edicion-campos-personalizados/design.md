## Context

El formulario de producto contiene un registro de valores por identificador de campo. Los controles de texto, número, fecha y booleano necesitan leer el estado actual de ese registro y actualizar una sola entrada por interacción.

## Decisions

- Usar el campo del formulario como origen de los valores, con una actualización funcional por identificador. Los controles numéricos conservan su borrador sin formatear mientras se edita.
- Reutilizar las reglas de validación por tipo para presentar los errores y bloquear el envío, preservando los valores falsos, cero, texto vacío y el borrado explícito.
- Restablecer el formulario al cerrar la hoja. En el listado, vincular la instancia del formulario al producto seleccionado para cargar sus valores al pasar a otra fila.
