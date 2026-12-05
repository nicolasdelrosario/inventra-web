## ADDED Requirements

### Requirement: Preparación y entrega del CSV de una tabla

La exportación de todos los resultados SHALL indicar en su botón que prepara el archivo y aceptar una sola solicitud pendiente por tabla. Antes de entregar el CSV, la aplicación MUST comprobar que sigue vigente la misma sesión, empresa y rol.

#### Scenario: Preparar y reintentar una exportación completa

- **WHEN** una persona pide todos los resultados y la descarga está pendiente o falla
- **THEN** el control SHALL indicar la espera, evitar solicitudes repetidas mientras dure y permitir reintentar después del fallo

#### Scenario: La sesión cambia mientras se prepara el archivo

- **WHEN** otra pestaña cambia la sesión, la empresa o el rol antes de una descarga interactiva pendiente
- **THEN** la interfaz MUST omitir la descarga e informar que la sesión cambió. La persona podrá continuar mediante el aviso de sesión.
