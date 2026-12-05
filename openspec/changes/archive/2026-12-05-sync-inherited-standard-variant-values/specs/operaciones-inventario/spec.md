## ADDED Requirements

### Requirement: Actualización de valores compartidos con la variante estándar

Al editar un producto que conserva el modo simple y tiene una sola variante llamada «Estándar» sin opciones, el servicio SHALL actualizar los campos de SKU y precios que coincidían con el producto anterior. MUST conservar los valores distintos y la identidad de la variante. El guardado SHALL ser atómico con la auditoría del producto.

#### Scenario: Cambiar los valores compartidos de un producto simple

- **WHEN** una persona guarda cambios de SKU o precios compartidos con «Estándar»
- **THEN** inventario y compras SHALL consultar los cambios en la misma variante. Las cantidades y los importes de las operaciones registradas SHALL conservarse.

#### Scenario: Variante con precio propio o conjunto de variantes comerciales

- **WHEN** una variante tiene un valor diferente al anterior del producto, o el producto tiene variantes comerciales o varias variantes
- **THEN** el servicio SHALL conservar esos valores. El formulario SHALL explicar cómo revisar los valores propios en la ficha.

#### Scenario: Nuevo SKU en uso por otra variante

- **WHEN** el cambio de un SKU compartido coincide con el de otra variante de la empresa
- **THEN** el servidor SHALL devolver un conflicto y conservar el producto, la variante y la auditoría previos.
