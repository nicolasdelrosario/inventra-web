## ADDED Requirements

### Requirement: Selección y unicidad del proveedor de producto

La ficha SHALL ofrecer proveedores activos de la empresa activa que aún puedan vincularse al producto. La consulta MUST exigir `UPDATE_PRODUCT` y `READ_SUPPLIER`. Las escrituras MUST preservar un solo vínculo por producto y proveedor y responder con un conflicto ante un duplicado.

#### Scenario: Opciones disponibles con varios vínculos

- **WHEN** una persona abre la hoja de alta de proveedor de producto
- **THEN** el selector SHALL incluir únicamente proveedores elegibles, independientemente de la página o los filtros de la tabla de vínculos.

#### Scenario: Ediciones concurrentes o repetidas

- **WHEN** dos solicitudes intentan crear el mismo vínculo o se intenta cambiar un vínculo a un proveedor ya asociado
- **THEN** la API SHALL devolver HTTP 409 para la escritura duplicada y conservar los vínculos válidos.

#### Scenario: Reintentar con una selección disponible

- **WHEN** la consulta de opciones falla o el proveedor elegido se vincula desde otra sesión antes de guardar
- **THEN** la hoja SHALL permitir volver a consultar, informar si se agotan las opciones y conservar los demás campos ingresados.
