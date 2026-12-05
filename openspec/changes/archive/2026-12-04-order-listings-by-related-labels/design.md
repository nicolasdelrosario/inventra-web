## Context

Varias columnas conservan el identificador de una relación para filtrar, aunque muestran un nombre. La tabla envía ese identificador también al ordenar.

## Goals / Non-Goals

- Resolver el orden con los campos relacionados ya disponibles en la consulta.
- Mantener el conjunto de resultados, los identificadores de la URL y los alias de orden existentes.

## Decisions

- Mapear los identificadores de columna a los nombres relacionados en los servicios. Para Responsable, usar el nombre y apellido que muestra la celda.
- Mantener el desempate por identificador de fila. La exportación completa aplica la misma consulta y el mismo orden.

## Risks / Trade-offs

- El orden por nombre sigue la intercalación configurada en PostgreSQL. Las relaciones ausentes usan el orden de valores nulos de la consulta.
