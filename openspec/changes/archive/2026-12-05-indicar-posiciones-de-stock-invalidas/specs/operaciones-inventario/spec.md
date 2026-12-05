## ADDED Requirements

### Requirement: Identificación de posiciones de stock con referencias inválidas

Control de stock SHALL identificar una posición histórica cuando su producto, variante o almacén no se puede comprobar en la empresa. La fila SHALL mantener sus cantidades y las referencias autorizadas. Las acciones de la posición SHALL omitirse mientras sus referencias sean inválidas.

#### Scenario: Revisar el stock enlazado desde el diagnóstico

- **WHEN** una persona abre una posición histórica con referencias inválidas
- **THEN** Control de stock SHALL mostrar el aviso de revisión, el saldo y las referencias verificables, con el menú de esa fila ausente.

#### Scenario: Posición válida con una referencia inactiva

- **WHEN** la posición pertenece a la empresa y sus referencias se pueden comprobar aunque estén inactivas
- **THEN** sus acciones SHALL conservar las reglas de inventario y los permisos vigentes.
