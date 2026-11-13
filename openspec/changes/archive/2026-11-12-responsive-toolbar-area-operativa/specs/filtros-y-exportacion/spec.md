# Spec Delta

## ADDED Requirements

### Requirement: Controles de listados adaptables al espacio disponible
Las barras compartidas de filtros y acciones, y la navegación de tablas asociada, MUST permanecer utilizables sin desbordamiento horizontal ni controles comprimidos en los anchos soportados.

#### Scenario: Viewport estrecho
- **WHEN** una persona usa un listado a 320px o 390px de ancho
- **THEN** filtros, acciones y controles de tabla MUST reacomodarse para ser visibles, operables y no provocar desbordamiento horizontal del contenedor

#### Scenario: Viewport intermedio con sidebar
- **WHEN** el listado se muestra a 768px con sidebar abierto
- **THEN** los controles MUST adaptarse al ancho restante y seguir siendo alcanzables sin superposición ni corte

#### Scenario: Anchos amplios
- **WHEN** el listado se muestra a 1024px o en desktop, con sidebar abierto o cerrado
- **THEN** filtros y acciones MUST conservar una disposición legible y coherente con el espacio disponible

#### Scenario: Navegación accesible de controles
- **WHEN** una persona navega la toolbar y paginación mediante teclado o tecnología asistiva
- **THEN** los controles MUST conservar nombres accesibles, orden de foco lógico y activación por teclado

### Requirement: Semántica de permisos y exportación preservada en layout responsive
El cambio de presentación MUST conservar permisos de acciones, filtros aplicados y el alcance explícito de exportación existente.

#### Scenario: Acción restringida por permiso
- **WHEN** una persona sin permiso de creación visualiza una tabla responsive
- **THEN** la acción de creación MUST continuar oculta y las acciones restantes conservar su comportamiento

#### Scenario: Exportación desde toolbar reacomodada
- **WHEN** una persona con acceso usa exportación en cualquiera de los anchos soportados
- **THEN** las opciones de exportación MUST conservar sus modalidades, alcance y autorización actuales
