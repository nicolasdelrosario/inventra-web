# Design

## Context

Las tablas y las exportaciones alimentan los mismos servicios con valores de búsqueda. Las consultas avanzadas distinguen columnas físicas, relaciones de texto y resoluciones específicas como la de etiquetas.

## Goals

Dejar la tabla disponible para corregir un enlace, conservar el alcance de las exportaciones y seguir usando las comparaciones nativas para referencias válidas.

## Decisions

- Validar el formato de referencia antes de enviar valores a PostgreSQL. El formato UUID canónico acepta hexadecimal con guiones y las comparaciones nativas admiten ambas formas de mayúsculas y minúsculas.
- Un criterio con un identificador inválido se evalúa como falso, incluido un criterio de exclusión. Los criterios válidos conservan la combinación AND u OR seleccionada.
- «Está vacío» y «No está vacío» respetan referencias nulas y conservan el tratamiento de textos o colecciones vacías.
- Mostrar «No disponible» si una selección activa ya no figura en las opciones, con los controles existentes para retirarla. El listado y la exportación aplican el mismo criterio.

## Risks / Trade-offs

Un conjunto de referencias con un valor malformado requiere corregir o retirar ese criterio para volver a obtener coincidencias. Retener el criterio evita convertir una exportación filtrada en una exportación más amplia.
