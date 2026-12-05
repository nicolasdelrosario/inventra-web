## MODIFIED Requirements

### Requirement: Exportaciones CSV con alcance explícito
El sistema MUST distinguir la exportación de la página actual, todos los resultados que cumplen los filtros y filas seleccionadas. Las modalidades completas MUST usar exactamente el mismo tenant, permisos y conjunto de filtros que el listado, sin limitarse inadvertidamente a filas de la página cargada.

#### Scenario: Exportar página actual
- **WHEN** se solicita exportar la página visible
- **THEN** el archivo MUST contener únicamente las filas de esa página, el interfaz MUST identificar este alcance y el nombre del archivo MUST incluir el número de página

#### Scenario: Exportar resultados filtrados
- **WHEN** se solicita exportar todos los resultados filtrados
- **THEN** el archivo MUST incluir todas las coincidencias autorizadas, dentro de límites de tamaño declarados, y el nombre del archivo MUST identificar los resultados. Si la descarga se completa sin truncamiento, el aviso SHALL indicar la cantidad de filas con el singular o plural que corresponda.

#### Scenario: Exportar selección
- **WHEN** se solicita exportar filas seleccionadas
- **THEN** el archivo MUST contener únicamente filas seleccionadas visibles/autorizadas según el contrato del listado y el nombre del archivo MUST identificar la selección
