## ADDED Requirements

### Requirement: Acciones de selección de tabla

La tabla SHALL mostrar una barra adaptable para las filas seleccionadas visibles. La barra SHALL permitir limpiar la selección completa y exportar las filas visibles seleccionadas. Si el rol permite eliminar en lote, el listado SHALL presentar una sola acción de eliminación para esa selección.

#### Scenario: Selección en pantalla estrecha

- **WHEN** una persona selecciona una fila en un listado de 320 px de ancho
- **THEN** cada control de selección SHALL caber en el ancho disponible y la navegación de páginas SHALL seguir siendo operable

#### Scenario: Limpiar con varias páginas seleccionadas

- **WHEN** una persona marca filas en dos páginas y activa «Limpiar selección» o pulsa Escape con la barra activa
- **THEN** todas las filas SHALL quedar desmarcadas, incluidas las de la otra página

#### Scenario: Exportar o recibir un rechazo de eliminación

- **WHEN** una persona exporta la selección o recibe un error al intentar eliminarla
- **THEN** las casillas seleccionadas SHALL conservar su estado y la operación SHALL usar únicamente las filas seleccionadas visibles
