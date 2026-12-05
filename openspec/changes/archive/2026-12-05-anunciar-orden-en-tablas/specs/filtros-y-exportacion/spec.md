## ADDED Requirements

### Requirement: Anuncio del orden aplicado a una tabla

Las tablas con ordenación SHALL comunicar sus criterios activos, la dirección y la prioridad a tecnologías de asistencia. La cabecera visible del criterio principal SHALL identificar su dirección de orden.

#### Scenario: Orden recuperado o modificado

- **WHEN** una persona abre un listado ordenado o cambia una dirección en el menú
- **THEN** la cabecera y la descripción de la tabla SHALL reflejar la dirección vigente. El menú SHALL identificar cada dirección con su nombre completo.

#### Scenario: Ordenación múltiple con una columna oculta

- **WHEN** se ordena por varios criterios y se oculta la columna principal
- **THEN** la descripción SHALL conservar los criterios y sus prioridades. Ninguna cabecera visible SHALL identificar un criterio secundario como principal.
