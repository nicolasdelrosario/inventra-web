## MODIFIED Requirements

### Requirement: Recuperación y presentación de reportes filtrados

La página de reportes SHALL conservar controles editables al recibir filtros inválidos y mostrar únicamente opciones autorizadas de la empresa. SHALL indicar el error y ofrecer una forma de corregirlo o limpiar los filtros. Cuando la consulta sea válida, SHALL mostrar etiquetas en español para el inventario y un estado explícito si no hay filas. El CSV SHALL conservar su encabezado y el orden de las columnas cuando un reporte válido no tenga datos.

#### Scenario: Rango de fechas invertido

- **WHEN** una persona envía un rango de movimientos cuya fecha inicial es posterior a la final
- **THEN** la página muestra el error y permite corregir las fechas enviadas sin abrir otro reporte

#### Scenario: Selección fuera de alcance

- **WHEN** un filtro identifica un almacén o producto de otra empresa o ya inexistente
- **THEN** la página muestra un error sin revelar el registro ni ofrecer la exportación de esa solicitud, y permite seleccionar una opción autorizada

#### Scenario: Reporte válido sin filas

- **WHEN** una consulta válida y autorizada no tiene coincidencias
- **THEN** la página muestra el estado vacío y la descarga CSV contiene solo los encabezados en su orden habitual

#### Scenario: Limpiar filtros del reporte

- **WHEN** una persona limpia los filtros desde una consulta de reportes
- **THEN** la página SHALL conservar el tipo de reporte activo y restablecer los controles, los resultados y la descarga a la consulta sin filtros
