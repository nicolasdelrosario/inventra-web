## ADDED Requirements

### Requirement: Consulta operativa de la bitácora
La bitácora SHALL permitir combinar filtros de entidad, acción e identificador exacto del registro. La consulta SHALL aplicar esos filtros dentro de la empresa activa antes de paginar.

#### Scenario: Avanzar y retroceder con filtros activos
- **WHEN** un administrador navega por páginas con filtros activos
- **THEN** la bitácora SHALL conservar los filtros y el orden por fecha e identificador, sin omitir ni duplicar eventos con la misma fecha.

#### Scenario: Cursor o filtro inválido
- **WHEN** el enlace contiene un cursor o filtro que no se puede validar
- **THEN** la pantalla SHALL indicar el problema y ofrecer una forma de retomar la consulta.

### Requirement: Detalle legible y navegación desde auditoría
La pantalla SHALL mostrar los eventos y sus valores redactados con etiquetas legibles en español. El listado SHALL adaptarse a pantallas estrechas y los detalles SHALL poder abrirse con teclado.

#### Scenario: Producto o movimiento vigente
- **WHEN** el registro asociado existe en la empresa activa y la persona puede consultarlo
- **THEN** la bitácora SHALL ofrecer el enlace a su detalle.

#### Scenario: Registro histórico sin acceso a detalle
- **WHEN** el registro asociado fue eliminado, pertenece a otra empresa o carece de una pantalla de detalle accesible
- **THEN** la bitácora SHALL conservar visible el evento redactado sin ofrecer un enlace a ese registro.
