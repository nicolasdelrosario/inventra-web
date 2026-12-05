## ADDED Requirements

### Requirement: Comprobar el contexto del espacio abierto

Las operaciones de la interfaz que envían el contexto de una vista protegida MUST compararlo con la sesión resuelta en el servidor. El contexto de la vista SHALL servir para detectar solicitudes desactualizadas y los permisos SHALL derivarse de la sesión.

#### Scenario: Operación de una pestaña desactualizada

- **WHEN** una solicitud operativa o de exportación indica un contexto distinto del de la sesión compartida
- **THEN** el servidor MUST rechazarla antes de leer o modificar datos para esa operación

#### Scenario: Solicitud en contexto actual

- **WHEN** el contexto de la vista coincide con la sesión
- **THEN** el servidor SHALL aplicar los permisos y el aislamiento de empresa vigentes
