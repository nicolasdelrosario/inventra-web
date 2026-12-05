## ADDED Requirements

### Requirement: Identificación y búsqueda de variantes en Kardex

La tabla de Kardex y sus CSV SHALL incluir el SKU de variante junto al producto y el almacén. El filtro por SKU SHALL respetar la empresa y los ámbitos de producto, lote y movimiento. La exportación de todos los resultados MUST aplicar el mismo filtro y orden que la consulta visible.

#### Scenario: Variantes de un mismo producto

- **WHEN** el historial reúne asientos de dos variantes de un producto
- **THEN** la tabla y los CSV SHALL identificar cada posición mediante el SKU de su variante, con su secuencia y saldo.

#### Scenario: Buscar un SKU en el historial

- **WHEN** la persona busca un SKU en los filtros básicos, avanzados o por comandos
- **THEN** la tabla, la paginación y el CSV filtrado MUST incluir las coincidencias autorizadas. Los operadores de contiene SHALL tratar los caracteres del SKU como texto literal.

#### Scenario: Variante histórica fuera de alcance

- **WHEN** el vínculo histórico a una variante está ausente o apunta fuera del producto y empresa autorizados
- **THEN** el listado y su CSV MUST dejar vacío el SKU de esa relación.
