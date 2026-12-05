## Context

La página genera el enlace con los filtros aplicados, y la ruta de descarga ya informa el truncamiento mediante un encabezado y el nombre del archivo.

## Goals / Non-Goals

- Hacer visible el resultado de la descarga, conservar el contexto del reporte y permitir reintentar.

## Decisions

- Mantener el enlace nativo como acceso al CSV. La activación normal en el navegador usa la misma ruta y presenta un estado accesible junto al enlace.
- Informar el recorte según la respuesta real del servidor. Conservar el nombre del archivo y usar el mismo mecanismo de descarga que los demás listados.
- Mostrar los estados junto a la acción y en el idioma del reporte.

## Risks / Trade-offs

- La descarga interactiva lee el archivo completo en memoria para decidir el estado y activar el guardado. El límite actual sigue aplicándose en la consulta.
