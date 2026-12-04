## ADDED Requirements

### Requirement: Identificar variantes y abrir el historial de un lote

La lista y la exportación de lotes SHALL identificar la variante por su nombre y SKU. La lista SHALL permitir ordenar por esa columna y ofrecer acceso al Kardex de cada lote a las personas con permiso de lectura de historial.

#### Scenario: Número de lote repetido en varias variantes

- **WHEN** dos lotes comparten número, producto y almacén
- **THEN** la lista y su CSV SHALL distinguirlos por el SKU de variante. En pantallas estrechas el SKU SHALL verse junto al número de lote. El orden de la lista SHALL ser estable al paginar.

#### Scenario: Abrir el historial desde una fila

- **WHEN** una persona con permiso de lectura de historial elige «Ver en Kardex»
- **THEN** el Kardex SHALL abrirse con el identificador exacto de ese lote. Los roles sin ese permiso no verán la acción.
