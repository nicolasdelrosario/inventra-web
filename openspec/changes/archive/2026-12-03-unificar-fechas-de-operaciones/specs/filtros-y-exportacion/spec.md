## ADDED Requirements

### Requirement: Límites de fecha de las tablas operativas

Los filtros de fecha de las tablas operativas MUST interpretar el día seleccionado independientemente de la zona del navegador. Para instantes MUST incluir el comienzo del día civil de Lima y usar un límite superior exclusivo al comienzo del día siguiente. Para días registrados MUST usar los límites UTC. Los filtros básicos, los avanzados y sus CSV MUST consultar las mismas fechas.

#### Scenario: Filtrar y exportar un día

- **WHEN** una persona selecciona un día en una tabla de operaciones y exporta los resultados filtrados
- **THEN** la tabla y el CSV incluyen los registros del día mostrado y excluyen los registros que caen en el día siguiente

#### Scenario: Valor de fecha vacío

- **WHEN** se filtra una columna de fecha por vacío o por no vacío
- **THEN** el sistema compara su nulidad sin convertir una cadena vacía a fecha
