## Context

La barra de la tabla exporta la página, la selección o los resultados filtrados. La acción colectiva también exporta la selección. El servidor ya devuelve un indicador de truncamiento y el límite aplicado.

## Decisions

- Usar la rutina de descarga CSV para los tres alcances. Adjuntar el número de página o el indicador de selección al nombre desde la exportación local, y usar los metadatos del servidor para nombrar los resultados truncados.
- Usar un enlace HTML de descarga para reportes. La respuesta del servidor establece el nombre del archivo y la consulta sigue usando los filtros aplicados.
