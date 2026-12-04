## ADDED Requirements

### Requirement: Ficha de lectura de proveedores

El listado SHALL enlazar con una ficha que identifique al proveedor, su estado y sus datos registrados. La ficha SHALL ofrecer los adjuntos históricos autorizados. La consulta SHALL exigir `READ_SUPPLIER` y limitarse a la empresa activa, incluidos sus proveedores inactivos.

#### Scenario: Consulta con permiso de lectura
- **WHEN** una persona con acceso de lectura selecciona un proveedor activo o inactivo desde el listado
- **THEN** la ficha SHALL mostrar sus datos, notas registradas y adjuntos históricos autorizados

#### Scenario: Identificador inválido o fuera de la empresa activa
- **WHEN** una persona abre una ficha con un identificador inválido, inexistente o ajeno
- **THEN** la ficha SHALL responder con el estado de página no encontrada sin revelar datos ni documentos
