## ADDED Requirements

### Requirement: Calendario para alertas de vencimiento

El sistema SHALL clasificar las alertas de vencimiento comparando la fecha registrada del lote con el día civil actual de `America/Lima`. La fecha actual y el día 30 siguiente SHALL estar incluidos en la ventana de próximo vencimiento.

#### Scenario: Cambio de fecha en Lima

- **WHEN** un lote con saldo vence el día actual de Lima y el calendario UTC ya indica el día siguiente
- **THEN** la alerta sigue siendo de próximo vencimiento hasta que empiece el siguiente día en Lima

#### Scenario: Límite de 30 días

- **WHEN** la fecha registrada de un lote con saldo está a 30 días calendario del día actual de Lima
- **THEN** el sistema muestra una alerta de próximo vencimiento
