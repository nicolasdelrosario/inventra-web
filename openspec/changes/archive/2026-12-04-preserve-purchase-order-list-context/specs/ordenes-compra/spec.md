## ADDED Requirements

### Requirement: Regreso al contexto del listado de órdenes

El detalle y el alta de órdenes SHALL conservar el término, el estado y la página válidos del listado desde el que se abrieron. El regreso SHALL aplicar ese contexto y conservar los permisos y el alcance de empresa. Una apertura directa sin contexto SHALL ofrecer el listado general.

#### Scenario: Abrir una orden desde resultados filtrados

- **WHEN** una persona abre el detalle desde una página con filtros y usa el enlace de regreso
- **THEN** el listado SHALL mostrar la misma consulta y página. Si la página ya no tiene resultados, SHALL ofrecer volver a la primera página de esa consulta.

#### Scenario: Consultar recepciones o revisar una versión guardada

- **WHEN** una persona cambia la página del historial o abre la versión guardada de un borrador
- **THEN** el detalle SHALL conservar el contexto del listado. El regreso MUST excluir la página de recepciones.

#### Scenario: Crear una orden desde el listado

- **WHEN** una persona abre el alta desde una consulta y crea un borrador
- **THEN** el detalle de la nueva orden SHALL ofrecer regresar a esa consulta.
