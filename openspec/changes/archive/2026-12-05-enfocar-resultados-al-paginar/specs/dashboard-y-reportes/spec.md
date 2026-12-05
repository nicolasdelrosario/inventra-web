## MODIFIED Requirements

### Requirement: Paginación de reportes de inventario

La vista SHALL consultar hasta 25 filas por página y una adicional para determinar si existe otra página. La persona SHALL poder llegar a todas las coincidencias, aun si el CSV está truncado.

#### Scenario: Avanzar con filtros aplicados

- **WHEN** una persona avanza o vuelve en el reporte
- **THEN** la vista muestra el tramo correspondiente del mismo orden y conserva el tipo y los filtros en la URL

#### Scenario: Ajustar filtros o abrir una página agotada

- **WHEN** se aplican o limpian filtros desde otra página, o se solicita una página fuera del resultado actual
- **THEN** la aplicación de filtros abre la primera página. Una página agotada indica el estado y ofrece volver a los resultados iniciales

#### Scenario: Consultar una tabla más ancha que la pantalla

- **WHEN** la tabla del reporte ocupa más ancho que el contenido visible
- **THEN** la región de resultados SHALL permitir desplazar las columnas con teclado y mostrar una indicación junto a la tabla en pantallas angostas

#### Scenario: Continuar desde el resultado con teclado

- **WHEN** la persona avanza o retrocede con el teclado o vuelve a la primera página desde una página agotada
- **THEN** el encabezado de resultados SHALL recibir el foco y el orden de Tab SHALL continuar a partir de ese encabezado.
