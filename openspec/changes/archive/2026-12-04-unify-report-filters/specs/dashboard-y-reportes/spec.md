## ADDED Requirements

### Requirement: Aplicación conjunta del tipo y los filtros de reporte

La página SHALL presentar el tipo de reporte y los filtros aplicables en un formulario con una única acción de consulta. Al cambiar de tipo, MUST mantener los valores editados y mostrar los campos aplicables. El envío SHALL incluir el tipo elegido y únicamente sus filtros aplicables, empezar en la primera página y usar la validación y los permisos del servidor. La descarga MUST corresponder a la consulta aplicada.

#### Scenario: Cambiar el tipo con filtros editados

- **WHEN** una persona selecciona un producto y un almacén y elige un reporte compatible
- **THEN** la consulta SHALL usar ese tipo y ambos filtros en un envío.

#### Scenario: Cambiar entre tipos con filtros distintos

- **WHEN** una persona elige Movimientos o Stock bajo antes de consultar
- **THEN** las fechas UTC SHALL mostrarse solo para Movimientos. Stock bajo MUST omitir el almacén. Al volver a un tipo compatible antes del envío, los campos SHALL recuperar sus valores editados.

#### Scenario: Limpiar o exportar filtros

- **WHEN** una persona limpia los filtros
- **THEN** la página SHALL consultar la primera página del tipo elegido sin filtros.
- **WHEN** una persona descarga un CSV mientras está editando los controles
- **THEN** el CSV MUST corresponder al tipo y a los filtros de los resultados vigentes.
