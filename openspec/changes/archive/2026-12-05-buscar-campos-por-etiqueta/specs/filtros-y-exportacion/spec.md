## ADDED Requirements

### Requirement: Búsqueda por nombre visible de los campos de tabla

Los selectores de campos de filtros avanzados y de orden SHALL encontrar coincidencias con el nombre que muestran en pantalla.

#### Scenario: Buscar un campo cuyo identificador difiere del nombre visible

- **WHEN** una persona escribe el nombre visible de un campo y elige el resultado
- **THEN** el selector SHALL aplicar el filtro o el orden al identificador del campo elegido.
