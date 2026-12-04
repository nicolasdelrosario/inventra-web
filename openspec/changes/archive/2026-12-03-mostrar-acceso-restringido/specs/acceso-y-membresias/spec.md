## MODIFIED Requirements

### Requirement: Autorización de servidor según permisos

El sistema MUST aplicar autorización en servidor a cada operación protegida usando la matriz vigente de roles y permisos, denegar por defecto cuando no exista permiso y no inferir autorizaciones de la interfaz cliente.

#### Scenario: Usuario sin permiso intenta una operación

- **WHEN** una sesión autenticada sin el permiso correspondiente solicita una operación protegida
- **THEN** el servidor la rechaza sin ejecutar cambios ni revelar datos protegidos

#### Scenario: Usuario autenticado abre una página restringida

- **WHEN** una sesión válida del espacio abre una página sin contar con el permiso requerido
- **THEN** la interfaz explica la restricción y da acceso al Resumen del mismo espacio
