## ADDED Requirements

### Requirement: Formatos de exportación sujetos a acuerdo
El conjunto de formatos admitidos SHALL permanecer sin cambios hasta aprobación expresa y revisión de esta especificación. Este delta no activa PDF ni Excel.

#### Scenario: Formato no aprobado
- **WHEN** se solicita PDF o Excel aún no aprobado
- **THEN** el sistema SHALL rechazarlo conforme al contrato vigente y no SHALL generar archivo.

#### Scenario: Descarga autorizada y aislada
- **WHEN** se evalúa una exportación aprobada en el futuro
- **THEN** los permisos y el tenant se SHALL validar en servidor tanto al generar como al entregar el archivo, sin exponer datos entre tenants.
