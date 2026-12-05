## Context

El número y las fechas pueden cambiar después de que alguien abre la hoja. Las fechas representan días de calendario y su combinación debe ser válida.

## Decisions

- Comparar el borrador con los metadatos que se mostraron al abrir la hoja. Comparar las fechas por día UTC y enviar la eliminación explícita de una fecha como nulo.
- Bloquear la fila del lote dentro de la empresa activa al verificar las fechas resultantes. Actualizar solo las columnas indicadas en la solicitud.
- Mantener el borrador y mostrar la fecha registrada que impide guardar un cambio. Conservar el foco en la acción de guardar durante el envío.

## Risks / Trade-offs

- Las ediciones de campos distintos se conservan cuando son compatibles. El servicio valida el par de fechas con los datos que encuentre después del bloqueo.
