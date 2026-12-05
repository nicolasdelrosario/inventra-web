## ADDED Requirements

### Requirement: Coherencia de existencias físicas con el mínimo global

El Resumen, la tabla y el CSV de Stock bajo SHALL usar el mismo saldo físico de la ficha del producto. Cada fila sumada MUST corresponder a la empresa activa, a una variante del producto y a un almacén autorizado. El reporte SHALL identificar la cantidad física y el mínimo global.

#### Scenario: Una posición histórica contiene una referencia incompatible

- **WHEN** una posición vincula el producto con una variante ajena o de otro producto, o con un almacén ajeno
- **THEN** el Resumen, la tabla y el CSV MUST excluir esa cantidad al evaluar el mínimo. La vista de stock abierta por el producto SHALL mostrar únicamente sus posiciones válidas sin revelar datos ajenos.

#### Scenario: Un producto tiene existencias reservadas, vencidas o en un almacén inactivo

- **WHEN** esas unidades pertenecen a posiciones válidas de un producto activo
- **THEN** la comparación con el mínimo global SHALL incluirlas como existencias físicas. Un producto activo sin posiciones válidas SHALL conservar un saldo de cero.

#### Scenario: Comparar existencias y mínimo en móvil

- **WHEN** una persona abre Stock bajo a 320 px
- **THEN** cada fila SHALL presentar el nombre enlazado y el SKU junto al mínimo y la cantidad física sin desplazamiento horizontal. El CSV SHALL conservar su esquema de columnas.
