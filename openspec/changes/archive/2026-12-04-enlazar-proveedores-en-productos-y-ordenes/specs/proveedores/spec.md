## ADDED Requirements

### Requirement: Acceso contextual a la ficha del proveedor

El detalle de una orden de compra y la sección Proveedores del producto SHALL enlazar con la ficha del proveedor asociado cuando el usuario tenga permiso de lectura de proveedores y la relación corresponda a su empresa activa.

#### Scenario: Proveedor inactivo o con nombre compartido
- **WHEN** una persona abre el enlace a un proveedor asociado desde una orden o un producto y el proveedor está inactivo o comparte nombre con otro
- **THEN** la ficha SHALL mostrar el registro exacto de la relación, incluido su estado y los datos autorizados
