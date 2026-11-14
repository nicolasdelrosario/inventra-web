# Spec Delta

## ADDED Requirements

### Requirement: Acceso demo aislado sin credenciales compartidas
El sistema MUST NOT publicar credenciales fijas de una cuenta de demostración. El acceso demo público MUST utilizar exclusivamente espacios temporales aislados y MUST NOT autorizar cuentas o empresas reales.

#### Scenario: Visitante inicia demo
- **WHEN** un visitante no autenticado solicita iniciar una demostración
- **THEN** recibe una sesión temporal aislada sin credenciales compartidas ni acceso a datos reales

#### Scenario: Página pública de demo
- **WHEN** un visitante no autenticado solicita la página pública de demostración
- **THEN** no recibe credenciales fijas y puede iniciar una demo aislada o recibe un error seguro si no está disponible

#### Scenario: Demo intenta modificar una cuenta
- **WHEN** una sesión demo intenta cambiar credenciales, invitar usuarios o iniciar una acción externa
- **THEN** el servidor rechaza la operación sin cambiar cuentas ni producir efectos externos
