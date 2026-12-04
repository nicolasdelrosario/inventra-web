## ADDED Requirements

### Requirement: Corrección de costos rechazados
El sistema MUST validar que el costo unitario convertido a céntimos cabe en el rango admitido antes de guardar. Si el servidor rechaza el registro, el formulario MUST mostrar el error y conservar los datos editables para reintentar.

#### Scenario: Costo unitario fuera de rango
- **WHEN** se intenta registrar un movimiento con un costo unitario superior a 2 147 483 647 céntimos
- **THEN** el sistema MUST mostrar un error de validación sin registrar el movimiento ni modificar el stock o el kardex

#### Scenario: Corrección después de un rechazo
- **WHEN** se rechaza una operación y la persona corrige los datos en el formulario abierto
- **THEN** la persona MUST poder reintentar el registro con los valores corregidos
