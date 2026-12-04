## ADDED Requirements

### Requirement: Consulta de sesión a demanda en navegador

La interfaz MUST consultar `/api/v1/auth/me` desde el navegador solo en los flujos que consumen la sesión cliente. Esto MUST NOT sustituir ninguna verificación de sesión en servidor.

#### Scenario: Abrir la portada o el inicio de sesión

- **WHEN** un visitante abre una página pública que no necesita la sesión en el navegador
- **THEN** la página carga sin pedir `/api/v1/auth/me`

#### Scenario: Aceptar invitación

- **WHEN** se carga la aceptación de una invitación
- **THEN** el flujo conserva su consulta de sesión cliente para decidir si debe pedir acceso o creación de cuenta
