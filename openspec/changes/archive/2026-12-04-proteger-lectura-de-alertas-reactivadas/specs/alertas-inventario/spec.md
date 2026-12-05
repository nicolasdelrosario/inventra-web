# Spec Delta

## ADDED Requirements

### Requirement: Lectura individual de la activación visible

La lectura individual SHALL incluir la fecha de activación del aviso mostrado. El servidor SHALL validar el valor y comprobarlo dentro de la transacción de lecturas del tenant. Cambiar datos de una condición activa conserva su fecha de activación. Reactivarla SHALL producir una fecha de activación distinta.

#### Scenario: Marcar desde una pestaña desactualizada

- **WHEN** un usuario intenta marcar como leída una activación que se resolvió o fue sustituida por otra de la misma alerta
- **THEN** el servidor devuelve `409` y conserva los estados de lectura. La interfaz anuncia el cambio y vuelve a consultar las notificaciones y el contador

#### Scenario: Leer la nueva activación

- **WHEN** una persona vuelve a marcar la alerta después de consultar la nueva activación
- **THEN** se guarda la lectura para esa persona con el alcance y la idempotencia habituales

#### Scenario: Falta la fecha de activación o es inválida

- **WHEN** la solicitud de lectura individual no identifica una activación con fecha ISO válida
- **THEN** el servidor rechaza la solicitud sin guardar una lectura
