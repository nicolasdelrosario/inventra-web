## MODIFIED Requirements

### Requirement: Paginación válida y recuperable
Los listados con paginación por número MUST interpretar página y tamaño como enteros positivos seguros con las mismas reglas en servidor e interfaz. MUST limitar la vista a 100 filas por página, mantener el límite propio de exportación y conservar los filtros al regresar de una página fuera de rango.

#### Scenario: Parámetros inválidos o tamaño grande
- **WHEN** se abre un listado con página o tamaño inválido, o se solicita más de 100 filas paginadas
- **THEN** el listado MUST usar valores predeterminados para los inválidos y limitar el tamaño válido a 100 filas

#### Scenario: Cambio de filtros u orden
- **WHEN** se cambian filtros, operador lógico u orden desde una página posterior
- **THEN** el listado MUST cargar desde la primera página con las nuevas condiciones

#### Scenario: Navegación a un enlace filtrado
- **WHEN** se vuelve a una URL con filtros sencillos distintos
- **THEN** los controles MUST reflejar los filtros que usa el listado

#### Scenario: Página fuera de rango con coincidencias
- **WHEN** la página solicitada está después de la última página de resultados
- **THEN** el listado MUST mostrar la situación y ofrecer acceso directo a la última página disponible

#### Scenario: Empates al recorrer páginas
- **WHEN** los registros permanecen iguales y varios comparten los valores de los campos de ordenación
- **THEN** el listado MUST usar un desempate estable para que cada coincidencia aparezca una vez al recorrer las páginas

#### Scenario: Restaurar orden de una columna con identificador derivado

- **WHEN** se abre un enlace cuyo orden válido usa una columna identificada mediante su definición de acceso
- **THEN** la cabecera y el menú SHALL mostrar la dirección activa. La tabla y su CSV MUST conservar el mismo orden solicitado.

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

#### Scenario: Reconocer visualmente la fila seleccionada

- **WHEN** la persona marca una casilla de selección de una fila visible
- **THEN** la fila SHALL mostrar el resaltado compartido de selección mientras su casilla siga marcada
