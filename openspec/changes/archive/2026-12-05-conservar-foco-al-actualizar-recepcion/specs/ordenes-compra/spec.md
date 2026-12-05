## ADDED Requirements

### Requirement: Reintento accesible de los datos de recepción

El formulario SHALL comunicar el estado de la actualización de partidas y lotes y mantener bloqueados los registros nuevos mientras falte una actualización válida.

#### Scenario: Se reintenta la actualización con el teclado

- **WHEN** una persona activa el reintento de actualización tras un fallo
- **THEN** el foco SHALL permanecer en un aviso que informa si la consulta está en curso, vuelve a fallar o termina correctamente
- **AND** las cantidades editadas SHALL mantenerse disponibles si la orden aún admite recepciones
