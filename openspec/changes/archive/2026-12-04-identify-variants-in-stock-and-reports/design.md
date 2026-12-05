## Context

Las consultas ya unen la variante por identificador, producto y empresa. Kardex usa esa relación para mostrar el SKU de variante y buscarlo como texto literal.

## Goals / Non-Goals

- Identificar la variante sin depender de que su nombre sea único.
- Mantener los nombres de los campos existentes y conservar los ámbitos por empresa y posición.

## Decisions

- Obtener el SKU de la variante incluida en la consulta autorizada. En Control de stock, incluir la columna junto a Variante y reutilizar el tratamiento de búsqueda literal de Kardex.
- En reportes, mostrar el SKU debajo del nombre de variante y añadir `variantSku` al final del CSV para conservar la posición de los encabezados anteriores.
- En Stock bajo, mantener la identificación por producto porque el saldo mínimo es agregado.

## Risks / Trade-offs

- Los CSV de Control de stock incluyen una columna nueva junto a `variantName`. Las relaciones históricas que no se pueden resolver dejan vacío el SKU.
