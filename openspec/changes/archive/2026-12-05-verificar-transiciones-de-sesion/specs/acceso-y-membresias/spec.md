## ADDED Requirements

### Requirement: Verificar el estado de la sesión antes de navegar

La interfaz SHALL cambiar de pantalla después de verificar la confirmación de la operación y la sesión actual. La verificación MUST usar una consulta sin caché.

#### Scenario: No se aplicó la sesión de la empresa solicitada

- **WHEN** el cambio obtiene una respuesta inesperada o todavía se confirma otra empresa, cuenta o rol
- **THEN** la pantalla SHALL permanecer disponible con un mensaje recuperable
- **AND** si la persona conserva el foco en la empresa elegida, SHALL poder reintentar desde el mismo botón

#### Scenario: El cierre no se puede confirmar

- **WHEN** el cierre obtiene una respuesta inesperada o la consulta aún confirma una sesión activa
- **THEN** la interfaz SHALL informar que no puede confirmar el cierre y SHALL permitir reintentar
