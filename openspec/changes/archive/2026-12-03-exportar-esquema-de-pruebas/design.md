## Context

Los dos importes del kardex usan columnas `bigint` y se leen como `BigInt`. Drizzle Kit intenta serializar el valor predeterminado JavaScript antes de generar su DDL y devuelve un archivo vacío.

## Goals / Non-Goals

Restablecer la exportación del esquema y el arranque de las integraciones en bases locales vacías. Se conserva el valor predeterminado de PostgreSQL y la representación de los importes en el código.

## Decisions

- Usar el literal SQL `0` en la declaración de ambas columnas. Comparar el DDL completo con la exportación previa obtenida mediante una precarga temporal.
- Añadir una comprobación del DDL a `pnpm test` para detectar una exportación vacía incluso cuando las pruebas con PostgreSQL estén desactivadas.

## Risks / Trade-offs

La comprobación ejecuta Drizzle Kit en un proceso breve. La conexión a PostgreSQL se reserva para las pruebas de integración.
