# Design

## Context

Las fichas comparten una sección de adjuntos históricos. La sesión ya identifica la demo y la API aplica el permiso de la entidad y el alcance de su empresa. El almacenamiento limita las descargas a 10 MiB.

## Decisions

- Usar el estado de la sesión para omitir la consulta en la demo. En otros espacios, asociar cada consulta a su usuario, empresa y entidad.
- Permitir el reintento del listado desde el estado de error. Solicitar la descarga desde la ficha y guardar el archivo solo después de recibir una respuesta exitosa.
- Reutilizar el mecanismo de descarga del navegador que usa el CSV y conservar los servicios de lectura existentes.
