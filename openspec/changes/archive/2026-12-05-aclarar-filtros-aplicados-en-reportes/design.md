## Context

El formulario mantiene los valores editados al cambiar de tipo de reporte. La tabla, la paginación y la descarga se generan con los parámetros aplicados en la URL.

## Decisions

- Mantener el borrador en el formulario y comparar los campos activos con los valores de la consulta cargada. Comunicar el cambio en un estado junto a «Ver reporte».
- Mostrar los filtros aplicados junto al título del resultado con nombres legibles y fechas en UTC. Usar solo parámetros ya validados y referencias autorizadas. Reutilizar la indicación de existencias físicas en las consultas con ese alcance.
- Usar el enlace «Limpiar filtros» con el tipo elegido. Al navegar, vaciar los controles también cuando el destino es la misma URL.

## Trade-offs

El aviso ocupa espacio en el formulario mientras haya cambios pendientes. El resultado muestra una línea de alcance cuando la consulta está sin filtros, o presenta los criterios activos en un grupo que se ajusta al ancho disponible.
