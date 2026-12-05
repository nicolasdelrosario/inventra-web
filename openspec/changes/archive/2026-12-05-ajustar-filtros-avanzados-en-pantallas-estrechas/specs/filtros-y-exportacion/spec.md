## MODIFIED Requirements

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

#### Scenario: Editar condiciones avanzadas en pantallas estrechas
- **WHEN** se abre el panel con filtros avanzados a 320 px o 390 px
- **THEN** cada condición SHALL reacomodar el campo, el operador, el valor y sus acciones sin desplazamiento horizontal. Las condiciones SHALL admitir desplazamiento vertical cuando lo requiera el espacio y conservar visibles las acciones de añadir y quitar filtros.

#### Scenario: Combinar y editar filtros avanzados por teclado
- **WHEN** se navega por las condiciones con el teclado
- **THEN** las acciones de quitar y reordenar SHALL anunciar su propósito y las opciones «Y» y «O» SHALL conservar el significado y los valores guardados de la combinación de filtros.

#### Scenario: Reordenar condiciones o prioridades por teclado
- **WHEN** se toma una condición de Filtros o una prioridad de Ordenar con el teclado, se mueve con las flechas y se suelta
- **THEN** el panel SHALL guardar el nuevo orden y reflejarlo en la URL.
