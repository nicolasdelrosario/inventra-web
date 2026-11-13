## ADDED Requirements

### Requirement: Evaluación de formatos PDF y Excel sin activación
El sistema SHALL conservar los formatos actualmente aprobados hasta acuerdo expreso y revisión de la especificación principal. Este cambio no habilita PDF ni Excel. Cualquier habilitación futura SHALL exportar las filas filtradas y autorizadas que muestra el reporte.

#### Scenario: Formatos no acordados
- **WHEN** PDF o Excel no hayan sido aprobados y especificados
- **THEN** el sistema SHALL NOT ofrecerlos como formatos disponibles.

#### Scenario: Aislamiento tenant y autorización
- **WHEN** se evalúa una exportación futura con usuario sin permiso o filtros que referencian otro tenant
- **THEN** la evaluación SHALL exigir denegación/exclusión segura sin datos ajenos en archivo, metadatos ni errores.

#### Scenario: Decisiones de límites
- **WHEN** se acuerdan los formatos
- **THEN** deben definirse límites de filas/tamaño, tiempo, concurrencia, paginación, columnas, fechas/zona horaria, moneda en céntimos, contenido imprimible, nombres de archivo, caducidad y acceso a descargas; no se fijan aquí.
