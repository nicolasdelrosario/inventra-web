## Context

Las dos hojas usan un formulario compartido, con la misma validación que las rutas de proveedores. El campo Nombre presenta el mensaje de error pero carece del estado accesible que permite encontrar el control inválido.

## Goals / Non-Goals

- Impedir que se escriban nuevos nombres vacíos y facilitar el pegado de valores válidos.
- Llevar el foco a la primera corrección pendiente y conservar los datos ingresados.

## Decisions

- Recortar los extremos del nombre antes de comprobar que tiene contenido. Convertir los textos opcionales vacíos en `null` y mantener la semántica de omisión en la API de edición.
- Conservar las reglas vigentes de formato para RUC, correo y teléfono con mensajes que indiquen la corrección.
- Usar los campos y mensajes existentes de Inventra con identificadores accesibles. Reutilizar el movimiento de foco de los formularios de catálogo.
- Usar el ancho disponible en móvil y desplazar los campos y adjuntos en una sola zona debajo del encabezado. Mantener las acciones al pie de la hoja.

## Risks / Trade-offs

- Si se abre un proveedor antiguo con nombre vacío, habrá que ingresar un nombre antes de guardar el formulario. Los registros con ese problema siguen disponibles para su revisión.
