## ADDED Requirements

### Requirement: Carga de valores donde se usan
La ficha de producto SHALL mostrar los valores guardados a quienes pueden consultarla. En el listado, la carga de valores personalizados SHALL limitarse al uso del formulario de edición de los productos de la página. Cuando la consulta se realiza para solo lectura o exportación, SHALL omitir la consulta de estos valores.

#### Scenario: Listado editable
- **WHEN** una persona con permiso de edición abre el listado y edita un producto
- **THEN** el formulario SHALL mostrar los valores de ese producto de la empresa activa, conservando el texto vacío, el número cero y el booleano falso

#### Scenario: Listado de solo lectura o exportación
- **WHEN** una persona abre el listado sin permiso de edición o exporta los resultados del catálogo
- **THEN** la consulta SHALL conservar los productos filtrados, sus columnas y sus etiquetas omitiendo los valores personalizados del formulario
