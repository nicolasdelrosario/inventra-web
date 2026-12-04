# Spec Delta

## MODIFIED Requirements

### Requirement: Búsqueda de catálogo al registrar movimientos

La hoja SHALL permitir buscar productos por nombre, SKU propio o SKU de variante. Las opciones SHALL mostrar nombre y SKU. Una entrada por compra o devolución SHALL ofrecer referencias activas. Una salida o traslado con origen SHALL ofrecer partidas con saldo físico en ese almacén y señalar los artículos inactivos. La consulta MUST limitarse a 20 productos de la empresa activa y exigir lectura de productos y, si consulta saldo, lectura de stock.

#### Scenario: Seleccionar una partida con el SKU de la variante

- **WHEN** la persona busca el SKU exacto de una variante disponible en el selector de productos
- **THEN** su producto aparece entre las primeras coincidencias y la persona puede elegirlo y localizar la variante por SKU

#### Scenario: Resultados vacíos o consulta de productos fallida

- **WHEN** el término carece de coincidencias o falla la consulta
- **THEN** el selector distingue los dos estados y permite corregir el término o reintentar manteniendo el borrador

#### Scenario: Datos inactivos o de otra empresa y permisos

- **WHEN** una consulta de sugerencias para compra o devolución coincide con un producto o variante inactivos, o una consulta de saldo apunta a un almacén de otra empresa
- **THEN** el servicio MUST excluir la coincidencia y MUST denegar la consulta si la persona carece del permiso requerido

#### Scenario: Cambiar el producto de una partida

- **WHEN** la persona elige un producto distinto para un ítem que ya tiene variante, lote, costo o cantidad
- **THEN** el formulario limpia la variante, el lote y el costo de ese ítem y conserva su cantidad y los demás ítems

#### Scenario: Retirar saldo de un artículo inactivo

- **WHEN** se busca un SKU inactivo con saldo en el almacén origen de una salida o traslado
- **THEN** el selector identifica el estado y permite elegir la partida. El servidor verifica el saldo, las reservas y los lotes al registrar el retiro

#### Scenario: Una selección queda fuera del nuevo almacén

- **WHEN** se cambia el origen o se abre una operación desde una posición de Stock con un artículo inactivo
- **THEN** la interfaz conserva la identidad de las referencias elegidas y muestra su estado. Si el origen carece de saldo, SHALL indicar la condición y permitir corregir la partida

## ADDED Requirements

### Requirement: Catálogo activo para entradas manuales

El servidor MUST comprobar el estado vigente del producto y de la variante antes de registrar una entrada manual por compra o devolución. Los ajustes de conteo y las recepciones de órdenes ya enviadas SHALL conservar sus reglas transaccionales.

#### Scenario: Desactivación mientras se prepara una entrada

- **WHEN** el producto o la variante de una partida por compra o devolución se desactiva tras abrir el formulario
- **THEN** la entrada se rechaza sin escrituras y la hoja conserva el borrador para elegir referencias activas

#### Scenario: Ajuste de conteo de un artículo inactivo

- **WHEN** una persona necesita corregir el saldo contado de un artículo inactivo
- **THEN** los selectores SHALL permitir identificarlo en la operación de ajuste. La corrección SHALL aplicar las reglas vigentes para existencias, reservas y lotes
