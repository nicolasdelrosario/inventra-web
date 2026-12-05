## ADDED Requirements

### Requirement: Seguimiento y envío recuperable de invitaciones

Usuarios SHALL ofrecer la consulta paginada y el envío de invitaciones a quienes tengan permiso de invitación en la empresa activa. La consulta MUST excluir datos de otras empresas y secretos de autenticación. La demo SHALL omitir ambos controles.

#### Scenario: Consultar el estado de una invitación

- **WHEN** una persona autorizada abre Invitaciones
- **THEN** la página SHALL mostrar correo, rol, estado y fecha correspondiente. Una invitación sin aceptación ni anulación SHALL mostrarse como pendiente mientras su vencimiento sea futuro, y como vencida desde la fecha de vencimiento
- **AND** las invitaciones aceptadas o anuladas conservan ese estado aunque haya pasado su fecha de vencimiento. Los resultados SHALL paginarse en orden estable

#### Scenario: Perfil sin permiso o sesión demo

- **WHEN** un perfil carece de permiso para invitar o se encuentra en la demo
- **THEN** la página MUST omitir el envío y la consulta de invitaciones, incluso al abrir su enlace directamente

#### Scenario: Envío fallido y recuperación

- **WHEN** falla el envío al confirmar la invitación
- **THEN** la hoja SHALL mostrar el error, conservar el correo y el rol, y permitir reintentar con teclado
- **AND** tras un envío confirmado, la interfaz SHALL mostrar la primera página de invitaciones con el nuevo registro
