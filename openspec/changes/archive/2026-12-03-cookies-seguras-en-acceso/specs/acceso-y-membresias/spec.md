## ADDED Requirements

### Requirement: Transporte seguro de la cookie de sesión

El inicio de sesión, el cambio de empresa y el inicio de la demo MUST emitir cookies de sesión `HttpOnly` con `SameSite=Lax` y ruta raíz. La cookie MUST usar `Secure` en producción, sobre HTTPS o al activar `COOKIE_SECURE`.

#### Scenario: Desarrollo local por HTTP

- **WHEN** el entorno de desarrollo recibe una solicitud HTTP y `COOKIE_SECURE` es `false`
- **THEN** la cookie conserva `HttpOnly` y se puede usar sobre HTTP local

#### Scenario: Emisión o renovación en producción

- **WHEN** el entorno de producción inicia o renueva una sesión
- **THEN** la cookie incluye `Secure`, independientemente del valor de `COOKIE_SECURE`
