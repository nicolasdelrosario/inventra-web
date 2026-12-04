# Design

## Context

La ficha monta tres tablas de TanStack con controles de URL de nuqs. Los CSV completos interpretan el mismo conjunto de parámetros con los esquemas de las tablas.

## Decisions

- Asignar un prefijo de URL por tabla con un mapa generado desde cada esquema. Usar su mapa en los controles de filtro, paginación, orden y modo, y en el análisis de consultas y exportaciones.
- Convertir los enlaces anteriores a parámetros por tabla y dar prioridad a los que ya estén escritos con prefijo. Conservar los parámetros ajenos y adaptar los criterios avanzados y de orden a campos admitidos en cada tabla.
- Aplicar el buscador de proveedores sobre el nombre unido a la consulta de la empresa. Compartir la lectura del producto entre secciones durante una misma solicitud.
