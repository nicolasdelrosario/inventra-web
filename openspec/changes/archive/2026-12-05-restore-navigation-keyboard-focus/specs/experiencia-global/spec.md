## ADDED Requirements

### Requirement: Nombres de controles compartidos

Los controles predeterminados para cerrar diálogos y hojas, limpiar la selección y anunciar carga, y la ruta de navegación SHALL exponer un nombre accesible en español. Los menús de acciones de fila SHALL identificar el registro cuando el listado dispone de un nombre o referencia.

#### Scenario: Recorrer los controles

- **WHEN** una persona enfoca el cierre de una hoja o la acción que limpia la selección de una tabla
- **THEN** el control SHALL comunicar su acción como «Cerrar» o «Limpiar selección», respectivamente.

#### Scenario: Abrir las acciones de un producto

- **WHEN** una persona enfoca el menú de acciones de un producto
- **THEN** el botón SHALL anunciar las acciones del registro e identificarlo con su nombre y SKU, y «Ver detalles» SHALL abrir la ficha al activarse con teclado.
