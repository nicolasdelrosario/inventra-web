## MODIFIED Requirements

### Requirement: Consulta operativa de la bitácora
La bitácora SHALL combinar filtros de entidad, acción, identificador exacto del registro y fechas opcionales. La consulta SHALL aplicar esos filtros dentro de la empresa activa antes de paginar.

#### Scenario: Avanzar y retroceder con filtros activos
- **WHEN** un administrador navega por páginas con filtros activos
- **THEN** la bitácora SHALL conservar los filtros y el orden por fecha e identificador, sin omitir ni duplicar eventos con la misma fecha.

#### Scenario: Cursor o filtro inválido
- **WHEN** el enlace contiene un cursor o filtro que no se puede validar
- **THEN** la pantalla SHALL indicar el problema y ofrecer una forma de retomar la consulta.

#### Scenario: Filtrar por días del calendario de Lima
- **WHEN** un administrador indica una fecha inicial, una final o ambas
- **THEN** la consulta SHALL incluir todos los eventos de las fechas indicadas en Lima y combinar el intervalo con los demás filtros de la empresa activa.

#### Scenario: Intervalo inválido
- **WHEN** una fecha no es válida o la fecha final precede a la inicial
- **THEN** el formulario SHALL señalar el error, conservar los controles válidos y esperar una consulta válida para mostrar eventos.

### Requirement: Acceso directo al historial de un registro

Desde un evento, el usuario SHALL poder abrir la consulta filtrada por entidad e identificador exacto, incluidos registros eliminados. La consulta SHALL limitarse a la empresa activa con permiso de auditoría.

#### Scenario: Cambios del mismo registro

- **WHEN** se activa el enlace de historial desde un evento
- **THEN** el listado SHALL consultar todas las acciones de todas las fechas del registro seleccionado. Cuando ese historial ya está abierto, el enlace se omite.

#### Scenario: Identificador inválido junto a filtros válidos

- **WHEN** la consulta tiene un identificador inválido y opciones válidas de entidad o acción
- **THEN** los filtros SHALL seguir editables con sus valores y señalar el error de identificador. La bitácora SHALL esperar una consulta válida antes de mostrar eventos.
