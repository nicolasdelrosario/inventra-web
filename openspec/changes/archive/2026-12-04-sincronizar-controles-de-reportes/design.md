# Design

## Context

Los formularios de reportes usan controles nativos con `defaultValue`, y «Limpiar filtros» usa navegación en el cliente. React conserva los controles si la página recibe otros parámetros y sigue usando la misma instancia del formulario.

## Decisions

- Identificar el contenedor de los formularios con los parámetros leídos de la URL, siguiendo el patrón del formulario de Auditoría. Cuando la consulta cambia, los controles toman sus valores iniciales de la nueva URL.
- Mantener los formularios nativos y el conjunto vigente de filtros válidos para cada reporte.
