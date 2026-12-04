## ADDED Requirements

### Requirement: Modo de filtros del listado de stock

El listado de stock MUST usar solo el grupo de filtros del modo activo para consultar las filas, calcular el total y exportar todos los resultados. El alcance por empresa y por posición exacta de stock MUST aplicarse en todos los modos.

#### Scenario: Cambiar de modo con filtros incompatibles
- **WHEN** el usuario cambia de modo con filtros básicos y reglas avanzadas definidos en la URL
- **THEN** la tabla, la paginación y el CSV completo MUST aplicar los filtros del modo visible y recuperar los valores correspondientes al volver a cada modo

#### Scenario: Filtrar un enlace a una posición de stock
- **WHEN** la URL identifica una posición exacta y se aplica un filtro en cualquier modo
- **THEN** el listado y la exportación MUST devolver esa posición únicamente si pertenece a la empresa activa y cumple el filtro del modo activo
