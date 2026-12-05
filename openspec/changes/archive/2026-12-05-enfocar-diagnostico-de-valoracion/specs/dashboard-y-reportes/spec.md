## ADDED Requirements

### Requirement: Acceso al diagnóstico desde el motivo de valoración incompleta

La valoración incompleta SHALL enlazar cada grupo de causas presente al diagnóstico filtrado para quienes tengan permiso de lectura de Kardex.

#### Scenario: El resumen detecta referencias y saldos por revisar

- **WHEN** una persona autorizada consulta una valoración incompleta por referencias y por costos o saldos
- **THEN** cada enlace SHALL abrir el grupo correspondiente de posiciones de la empresa activa
