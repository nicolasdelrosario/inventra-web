## ADDED Requirements

### Requirement: Filtro explícito de actividad en listados administrativos

Los listados de productos, variantes, categorías, unidades de medida, etiquetas, proveedores y miembros, y sus exportaciones CSV, SHALL incluir activos e inactivos cuando Estado esté vacío. Los resultados SHALL respetar la empresa y los permisos de lectura correspondientes.

#### Scenario: Abrir o limpiar el listado
- **WHEN** una persona autorizada abre el listado sin un filtro de Estado o limpia el filtro
- **THEN** la tabla, el total y la exportación SHALL incluir ambos estados entre los registros que cumplen los otros filtros

#### Scenario: Elegir un estado
- **WHEN** una persona elige Activo o Inactivo en el filtro básico
- **THEN** el filtro visible y la URL SHALL representar un solo estado, y el listado y la exportación SHALL incluir únicamente coincidencias de ese estado
