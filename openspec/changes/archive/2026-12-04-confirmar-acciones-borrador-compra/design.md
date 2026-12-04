## Context

Registrar el envío y cancelar el borrador tienen restricciones de estado y permisos en el servidor. El detalle ya actualiza esos controles leyendo el resultado desde el servidor.

## Decisions

- Reutilizar el diálogo de alerta del sistema de diseño para nombrar la acción y presentar su consecuencia antes de solicitar el cambio.
- Mantener deshabilitadas las acciones durante la solicitud y la actualización del detalle. El diálogo devuelve el foco al botón de origen si la persona vuelve al borrador.
- Mantener el resultado en los avisos habituales del detalle y leer el estado definitivo del servidor antes de volver a habilitar acciones.
