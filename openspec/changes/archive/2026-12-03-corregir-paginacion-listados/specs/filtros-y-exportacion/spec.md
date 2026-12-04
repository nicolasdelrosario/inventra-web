## ADDED Requirements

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
