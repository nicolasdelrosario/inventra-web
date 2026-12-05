## ADDED Requirements

### Requirement: SKU de variante en reportes desglosados

Los reportes Stock actual, Por almacén, Por categoría y Movimientos SHALL mostrar el SKU de variante junto a su nombre. Su CSV MUST añadir `variantSku` al final y preservar el campo `sku` como SKU del producto. Stock bajo SHALL seguir agrupado por producto.

#### Scenario: Descargar posiciones por variante

- **WHEN** una persona consulta o descarga un reporte desglosado
- **THEN** las filas SHALL identificar la variante autorizada de cada saldo o movimiento sin cambiar sus cantidades, filtros u orden.

#### Scenario: Reporte desglosado sin resultados

- **WHEN** una consulta válida no tiene coincidencias
- **THEN** su CSV MUST incluir el nuevo encabezado en el mismo orden que un reporte con datos.
