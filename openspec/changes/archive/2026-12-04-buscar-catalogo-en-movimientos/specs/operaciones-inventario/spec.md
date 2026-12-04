# Spec Delta

## ADDED Requirements

### Requirement: Búsqueda de catálogo al registrar movimientos

La hoja SHALL permitir buscar productos activos por nombre, SKU propio o SKU de una variante activa, y filtrar sus variantes activas por nombre o SKU. Las opciones SHALL mostrar nombre y SKU. La consulta de productos MUST limitarse a 20 resultados de la empresa activa y exigir permiso de lectura de productos.

#### Scenario: Seleccionar una partida con el SKU de la variante

- **WHEN** la persona busca el SKU exacto de una variante activa en el selector de productos
- **THEN** su producto aparece entre las primeras coincidencias y la persona puede elegirlo y localizar la variante por SKU

#### Scenario: Resultados vacíos o consulta de productos fallida

- **WHEN** el término carece de coincidencias o falla la consulta
- **THEN** el selector distingue los dos estados y permite corregir el término o reintentar manteniendo el borrador

#### Scenario: Datos inactivos o de otra empresa y permisos

- **WHEN** una consulta de opciones coincide con un producto inactivo o ajeno, o solo con el SKU de una variante inactiva o ajena
- **THEN** el servicio MUST excluir esa coincidencia y MUST denegar la consulta si la persona carece del permiso de lectura de productos

#### Scenario: Cambiar el producto de una partida

- **WHEN** la persona elige un producto distinto para un ítem que ya tiene variante, lote, costo o cantidad
- **THEN** el formulario limpia la variante, el lote y el costo de ese ítem y conserva su cantidad y los demás ítems
