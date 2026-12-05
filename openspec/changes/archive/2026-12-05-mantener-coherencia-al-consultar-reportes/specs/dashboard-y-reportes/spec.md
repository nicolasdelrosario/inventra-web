## MODIFIED Requirements

### Requirement: Recuperación y presentación de reportes filtrados

La página de reportes SHALL conservar controles editables al recibir filtros inválidos y mostrar únicamente opciones autorizadas de la empresa. SHALL indicar el error y ofrecer corregir o limpiar los filtros. Una consulta válida SHALL mostrar etiquetas en español y un estado si no hay filas. El CSV vacío SHALL conservar el encabezado y el orden de columnas. Cada respuesta SHALL comprobar las referencias del filtro y consultar sus filas en la misma vista de los datos.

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

#### Scenario: Eliminación de una referencia durante la consulta

- **WHEN** se confirma la eliminación del producto o almacén filtrado después de que una solicitud haya comprobado que existe
- **THEN** la respuesta en curso SHALL conservar los resultados de la vista en la que comprobó la referencia. Una nueva consulta SHALL indicar que la referencia ya no está disponible. La exportación de esa nueva consulta SHALL devolver HTTP 400.

#### Scenario: Exportar desde una página que conserva una selección retirada

- **WHEN** la descarga desde un reporte abierto se rechaza porque sus filtros dejaron de ser válidos
- **THEN** la interfaz SHALL anunciar que la persona puede corregir los filtros y consultar el reporte desde «Ver reporte».
