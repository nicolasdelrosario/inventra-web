## ADDED Requirements

### Requirement: Aislamiento de filtros guardados entre modos

En una tabla con filtrado básico y avanzado, el listado, el conteo y el CSV completo MUST construir condiciones solo para el modo activo. Las reglas guardadas del otro modo SHALL permanecer disponibles al volver a ese modo.

#### Scenario: Abrir en modo básico un enlace con una regla avanzada obsoleta

- **WHEN** el enlace contiene una regla avanzada que se refiere a un campo antiguo o a un valor incompatible y está activo el modo básico
- **THEN** el listado y el CSV SHALL aplicar los filtros básicos dentro del alcance autorizado.

#### Scenario: Activar una regla avanzada incompatible

- **WHEN** el modo avanzado o por comandos está activo y se usa una regla incompatible
- **THEN** el servicio MUST aplicar las validaciones habituales de las reglas avanzadas.
