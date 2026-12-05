## MODIFIED Requirements

### Requirement: Búsqueda de catálogo al registrar movimientos

El selector SHALL buscar por nombre, SKU de producto o SKU de variante y mostrar nombre y SKU. El servidor MUST limitar la consulta a 20 productos de la empresa activa y exigir lectura de productos, stock al consultar saldo y variantes al devolver su detalle. Una entrada por compra o devolución SHALL ofrecer referencias activas. Una salida o traslado SHALL exigir el origen antes de buscar y ofrecer referencias con saldo físico en ese almacén, indicando las inactivas.

#### Scenario: Seleccionar una partida con el SKU de la variante

- **WHEN** el término coincide exactamente con el SKU de una sola variante elegible de un producto
- **THEN** la opción SHALL identificar el producto y el nombre y SKU de la variante y SHALL seleccionar ambos al confirmarla

#### Scenario: Búsqueda parcial o ambigua

- **WHEN** el término es parcial o coincide con más de una variante elegible de un producto
- **THEN** la opción SHALL permitir elegir el producto y continuar con la selección manual de variante

#### Scenario: Resultados vacíos o consulta de productos fallida

- **WHEN** el término carece de coincidencias o falla la consulta
- **THEN** el selector distingue los dos estados y permite corregir el término o reintentar manteniendo el borrador

#### Scenario: Datos inactivos o de otra empresa y permisos

- **WHEN** una consulta de sugerencias para compra o devolución coincide con un producto o variante inactivos, o una consulta de saldo apunta a un almacén de otra empresa
- **THEN** el servicio MUST excluir la coincidencia y MUST denegar la consulta si la persona carece del permiso requerido

#### Scenario: Cambiar el producto de una partida

- **WHEN** se elige otro producto o variante para un ítem que ya tiene lote, costo o cantidad
- **THEN** el formulario SHALL mantener la cantidad y los demás ítems y limpiar el lote y el costo asociados a la referencia anterior. La misma referencia SHALL conservar la edición

#### Scenario: Retirar saldo de un artículo inactivo

- **WHEN** se busca un SKU inactivo con saldo en el almacén origen de una salida o traslado
- **THEN** el selector identifica el estado y permite elegir la partida. El servidor verifica el saldo, las reservas y los lotes al registrar el retiro

#### Scenario: Una selección queda fuera del nuevo almacén

- **WHEN** se cambia el origen o se abre una operación desde una posición de Stock con un artículo inactivo
- **THEN** la interfaz conserva la identidad de las referencias elegidas y muestra su estado. Si el origen carece de saldo, SHALL indicar la condición y permitir corregir la partida
