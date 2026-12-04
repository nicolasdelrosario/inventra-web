## ADDED Requirements

### Requirement: Corrección de un número de lote repetido

El servicio SHALL responder con HTTP 409 cuando la creación o edición infrinja la unicidad del número para la empresa, producto, variante y almacén. La hoja SHALL mostrar el conflicto, conservar el borrador y permitir corregirlo. El servidor MUST conservar los saldos y referencias de los lotes existentes ante un rechazo.

#### Scenario: Número repetido en la misma posición

- **WHEN** una persona crea un lote o cambia su número a uno que ya existe para la misma posición
- **THEN** el servicio SHALL devolver un conflicto y la hoja SHALL mostrar el motivo mientras conserva las selecciones y fechas. La persona podrá corregir el número y volver a guardar.

#### Scenario: Mismo número en otra posición

- **WHEN** el número coincide con uno de otra empresa, producto, variante o almacén
- **THEN** esa coincidencia SHALL permitir registrar el lote si sus datos y permisos son válidos, sin revelar registros ajenos.

#### Scenario: Controles y posición identificables en edición

- **WHEN** se abre la hoja para editar un lote
- **THEN** la hoja SHALL mostrar su producto, variante y almacén, ofrecer controles con etiquetas accesibles y cargar sus datos guardados. En una pantalla estrecha SHALL utilizar el ancho disponible.
