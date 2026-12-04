## ADDED Requirements

### Requirement: Pie de tabla según resultados y selección visible

Las tablas SHALL mostrar un aviso accesible cuando la consulta devuelve cero resultados. Con un total confirmado de cero, SHALL omitir el pie de paginación y conservar los filtros y acciones disponibles. El contador SHALL mostrarse cuando hay filas seleccionadas en la página visible. Las casillas SHALL nombrar en español la selección de una fila o de todas las filas de la página actual.

#### Scenario: Filtro sin coincidencias

- **WHEN** una tabla devuelve un total de cero después de aplicar un filtro
- **THEN** el aviso permanece visible, los filtros pueden ajustarse y el pie de paginación se vuelve a mostrar cuando hay coincidencias
- **AND** la selección de toda la página permanece deshabilitada mientras no haya filas visibles

#### Scenario: Seleccionar y deseleccionar filas

- **WHEN** se seleccionan filas de una página disponible y luego se borra la selección
- **THEN** el contador informa la selección visible y desaparece al quedar vacía
- **AND** la casilla del encabezado anuncia que su alcance corresponde a esta página

#### Scenario: Página solicitada fuera de rango con resultados

- **WHEN** permanecen resultados después de una eliminación, pero la página solicitada deja de existir
- **THEN** se ofrece acceso directo a la última página disponible sin quitar los filtros
