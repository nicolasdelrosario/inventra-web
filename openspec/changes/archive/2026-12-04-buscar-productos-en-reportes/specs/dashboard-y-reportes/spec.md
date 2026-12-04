# Spec Delta

## ADDED Requirements

### Requirement: Búsqueda de productos en reportes

El filtro SHALL consultar el producto aplicado por su identificador para preparar la página. Al abrir el selector o introducir un término, SHALL permitir buscar por nombre o SKU y mostrar hasta 20 coincidencias autorizadas de la empresa activa, incluidos los productos inactivos identificados.

#### Scenario: Abrir un reporte sin filtro de producto

- **WHEN** se abre la página y el selector está cerrado
- **THEN** el reporte SHALL preparar sus resultados y controles sin cargar el catálogo de productos

#### Scenario: Buscar fuera de las primeras opciones

- **WHEN** el usuario escribe el nombre o SKU de un producto local, incluso inactivo
- **THEN** puede encontrarlo y seleccionarlo con teclado. Una búsqueda fallida conserva el filtro y ofrece reintentar la consulta

#### Scenario: Mantener o quitar una selección

- **WHEN** se abre otra página o se corrigen las fechas de un reporte filtrado
- **THEN** se muestra el producto aplicado. El usuario puede quitar ese producto y aplicar el reporte con los demás filtros
