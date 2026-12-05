## ADDED Requirements

### Requirement: Identificación de variantes en Control de stock

Control de stock SHALL mostrar el SKU de la variante además del SKU del producto e incluir ambos en sus CSV. El filtro por SKU de variante MUST respetar la empresa y el alcance por producto o posición de stock.

#### Scenario: Variantes con el mismo nombre

- **WHEN** una consulta reúne posiciones de variantes homónimas del mismo producto
- **THEN** la tabla y el CSV SHALL identificarlas mediante sus distintos SKU de variante.

#### Scenario: Filtrar un SKU

- **WHEN** una persona busca un SKU de variante con los filtros básicos o avanzados
- **THEN** la tabla, la paginación y el CSV de resultados MUST usar el mismo filtro. Los operadores de contiene SHALL tratar los caracteres del SKU como texto literal.
