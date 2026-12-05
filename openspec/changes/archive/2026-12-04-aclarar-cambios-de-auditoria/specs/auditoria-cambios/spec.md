# Spec Delta

## ADDED Requirements

### Requirement: Comparación de actualizaciones auditadas

Cuando una actualización tiene instantáneas anterior y posterior, los detalles SHALL presentar juntos los valores redactados que cambiaron y ofrecer acceso a ambas instantáneas completas. Los campos textuales conservan únicamente las etiquetas de cambios aprobadas.

#### Scenario: Comparar cantidades y asociaciones

- **WHEN** una persona abre el detalle de una actualización con valores modificados
- **THEN** puede leer los valores anterior y posterior de cada cambio a 320 px. La comparación SHALL distinguir una ausencia de un valor nulo y omitir listas de identificadores cuyo único cambio sea el orden

#### Scenario: Consulta de una sola instantánea

- **WHEN** el evento solo tiene una instantánea redactada
- **THEN** el detalle SHALL mantener sus valores consultables y su identificación histórica

### Requirement: Acceso directo al historial de un registro

Desde un evento, el usuario SHALL poder abrir la consulta filtrada por entidad e identificador exacto, incluidos registros eliminados. La consulta SHALL limitarse a la empresa activa con permiso de auditoría.

#### Scenario: Cambios del mismo registro

- **WHEN** se activa el enlace de historial desde un evento
- **THEN** el listado SHALL consultar todas las acciones del registro seleccionado. Cuando ese historial ya está abierto, el enlace se omite

#### Scenario: Identificador inválido junto a filtros válidos

- **WHEN** la consulta tiene un identificador inválido y opciones válidas de entidad o acción
- **THEN** los filtros SHALL seguir editables con sus valores y señalar el error de identificador. La bitácora SHALL esperar una consulta válida antes de mostrar eventos
