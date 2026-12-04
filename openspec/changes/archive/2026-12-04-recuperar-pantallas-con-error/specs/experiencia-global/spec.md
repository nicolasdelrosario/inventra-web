## ADDED Requirements

### Requirement: Recuperación de un fallo inesperado al cargar una página

La página SHALL anunciar en español un fallo inesperado y ofrecer una acción para reintentar la carga con la dirección y parámetros actuales. El mensaje SHALL proteger los detalles internos del error.

#### Scenario: Fallo del contenido de una página de trabajo

- **WHEN** falla una consulta del contenido y ya se pudo cargar el espacio de trabajo
- **THEN** la cabecera y la navegación permanecen disponibles, y el contenido comunica el error y muestra un control «Reintentar» accesible por teclado

#### Scenario: Recuperar la carga después de un fallo transitorio

- **WHEN** la causa del fallo se resuelve y la persona activa «Reintentar»
- **THEN** una nueva solicitud recupera la página con los filtros y parámetros que tenía al fallar

#### Scenario: Fallo al cargar la estructura del espacio de trabajo

- **WHEN** el fallo inesperado impide cargar la cabecera y la navegación
- **THEN** la aplicación presenta el mismo mensaje de error y permite reintentar la carga
