## ADDED Requirements

### Requirement: Historial por proveedor exacto

El listado SHALL admitir un identificador de proveedor y aplicar ese alcance además de búsqueda y estado. La paginación y el regreso desde una orden MUST mantener el proveedor. La pantalla SHALL identificar el alcance y ofrecer acceso al listado general.

#### Scenario: Proveedores homónimos

- **WHEN** la empresa tiene dos proveedores con el mismo nombre y se abre el historial de uno
- **THEN** las páginas SHALL incluir solo las órdenes de la relación seleccionada.

#### Scenario: Limpiar la búsqueda y el estado

- **WHEN** se limpian los filtros dentro de un historial de proveedor
- **THEN** el listado SHALL volver a la primera página de ese proveedor. Al elegir «Ver todas las órdenes», SHALL abrir el listado general.

#### Scenario: Identificador inválido, desconocido o ajeno

- **WHEN** una solicitud de listado indica un proveedor no disponible en la empresa activa
- **THEN** la consulta MUST devolver cero coincidencias y omitir los datos del proveedor.
