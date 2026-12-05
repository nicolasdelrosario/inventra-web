## ADDED Requirements

### Requirement: Disponibilidad del proveedor en vínculos con productos

Una asignación nueva o un cambio de proveedor MUST utilizar un proveedor activo de la empresa. Los vínculos anteriores SHALL conservarse si el proveedor se desactiva. La interfaz SHALL señalar su estado y permitir editar las condiciones del vínculo.

#### Scenario: Desactivar un proveedor entre selección y guardado

- **WHEN** se guarda un vínculo nuevo o se reasigna uno después de que se desactivó el proveedor elegido
- **THEN** el servidor SHALL devolver un conflicto sin alterar el vínculo anterior
- **AND** la hoja de alta SHALL actualizar los proveedores disponibles y conservar las demás condiciones ingresadas

#### Scenario: Editar condiciones tras desactivar el proveedor

- **WHEN** una persona modifica el precio, el plazo o el SKU de una asociación existente
- **THEN** la hoja SHALL indicar si el proveedor está inactivo y el servidor SHALL guardar los cambios manteniendo el proveedor asociado

#### Scenario: Cambiar condiciones mientras se reasigna un proveedor

- **WHEN** otra sesión reasigna el proveedor y después se envía una edición que solo indica condiciones comerciales
- **THEN** la edición SHALL actualizar dichas condiciones y conservar la reasignación vigente

#### Scenario: Volver a editar después de guardar las condiciones

- **WHEN** se vuelve a abrir una edición después de que se confirme el guardado
- **THEN** la hoja SHALL cargar las condiciones actualizadas del vínculo

### Requirement: Continuidad de la edición desde el listado de proveedores

La hoja SHALL identificar al proveedor seleccionado y explicar el efecto de su estado. Al cerrar, la acción de su fila SHALL recuperar el foco si continúa visible.

#### Scenario: Cancelar y editar otra fila

- **WHEN** una persona cancela un borrador y abre la edición de otro proveedor con teclado o puntero
- **THEN** la segunda hoja SHALL mostrar los datos de su proveedor y la tabla SHALL seguir disponible al cerrarla
