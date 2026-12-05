## ADDED Requirements

### Requirement: Motivos del diagnóstico de valoración

El diagnóstico SHALL mostrar todas las posiciones pendientes o limitarse a referencias inconsistentes o a costos y saldos. La consulta MUST aplicar el motivo antes de ordenar y paginar y mantener el permiso de lectura de Kardex y la empresa activa.

#### Scenario: Navegar dentro de un motivo

- **WHEN** una persona elige un motivo desde el resumen o el diagnóstico
- **THEN** la lista SHALL identificar el motivo activo y la paginación SHALL conservarlo y enfocar los resultados

#### Scenario: Consultar un motivo sin coincidencias

- **WHEN** se solicita un motivo sin posiciones pendientes
- **THEN** la pantalla SHALL ofrecer el estado vacío para ese motivo y permitir consultar todos los motivos
