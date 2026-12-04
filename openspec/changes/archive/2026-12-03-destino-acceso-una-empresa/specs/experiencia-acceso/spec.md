## ADDED Requirements

### Requirement: Destino accesible al iniciar sesión

El inicio de sesión con una sola empresa activa MUST abrir el Resumen para cualquier rol de esa empresa, salvo al retomar una invitación válida.

#### Scenario: Cuenta de solo lectura en una empresa

- **WHEN** la persona inicia sesión con una única membresía activa de solo lectura
- **THEN** ve el Resumen sin pasar por una vista que exija permiso para administrar usuarios
