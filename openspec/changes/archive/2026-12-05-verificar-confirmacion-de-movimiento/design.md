## Context

El servidor ya deduplica las solicitudes de registro con clave. La hoja necesita comprobar que la respuesta recibida corresponde al intento guardado en la pestaña.

## Decisions

- Emitir `x-inventra-movement-key` después de validar la solicitud y autorizar la creación en la empresa activa.
- Aceptar la confirmación con HTTP `201`, la clave original y un UUID de movimiento válido. Los rechazos de dominio `400` y `409` recuperan la edición cuando corresponden a la clave original.
- Mantener el reintento enfocado mientras se confirma la solicitud. Al cerrar la hoja, devolver el foco a la acción que la abrió.

## Risks / Trade-offs

- Una respuesta que pierda el encabezado requiere reintentar desde la pestaña.
