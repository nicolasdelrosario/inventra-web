## ADDED Requirements

### Requirement: Continuidad del foco al guardar lecturas

Las superficies que permiten marcar alertas como leídas SHALL mantener el foco en la acción durante el guardado y evitar solicitudes repetidas desde esa acción. La confirmación SHALL anunciarse. Si la persona ya movió el foco, la respuesta MUST respetar su nueva ubicación.

#### Scenario: Marcar una alerta que permanece visible

- **WHEN** una persona mantiene el foco en la acción hasta que se guarda la lectura y la fila permanece en el listado
- **THEN** el foco SHALL pasar al enlace de esa alerta.

#### Scenario: Quitar una fila o terminar la lectura colectiva

- **WHEN** la lectura, el filtro vigente o un conflicto puede retirar la acción enfocada
- **THEN** el foco SHALL quedar en el filtro activo o en la sección de alertas. La interfaz SHALL actualizar el contador.

#### Scenario: Error recuperable

- **WHEN** la solicitud falla y la persona mantiene el foco en la acción
- **THEN** la interfaz SHALL anunciar el error y permitir reintentar desde el mismo control.
