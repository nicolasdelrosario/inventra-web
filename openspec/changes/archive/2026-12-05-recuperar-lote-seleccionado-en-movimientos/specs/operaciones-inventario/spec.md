## ADDED Requirements

### Requirement: Recuperación de un lote elegido en un movimiento

El formulario SHALL conservar el lote explícito y las cantidades al reintentar su consulta. Si la consulta sigue pendiente o falla, MUST impedir enviar esa selección explícita.

#### Scenario: Reintentar la consulta de un lote elegido

- **WHEN** falla la consulta de los lotes de una posición
- **THEN** la hoja SHALL mostrar el error junto al selector, conservar el nombre elegido si está disponible y ofrecer reintentar. El foco SHALL permanecer en el grupo del campo durante el reintento.

#### Scenario: El lote elegido deja de estar disponible

- **WHEN** la lista confirmada de la posición ya no incluye el lote elegido
- **THEN** la hoja SHALL identificar esa selección como no disponible y permitir reemplazarla sin perder la cantidad de la partida.
