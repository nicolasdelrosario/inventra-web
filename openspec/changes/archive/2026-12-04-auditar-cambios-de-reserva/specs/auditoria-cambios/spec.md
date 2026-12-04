## MODIFIED Requirements

### Requirement: Registro de cambios de negocio

El sistema SHALL registrar para mutaciones de productos, empresas, membresías, movimientos y reservas de stock el actor, acción, entidad, valores anterior y posterior y fecha. En operaciones autenticadas, el actor SHALL ser el usuario autenticado. En operaciones automáticas aplicables, SHALL ser un actor de sistema explícito. El registro SHALL compartir la transacción de la mutación para evitar un cambio comprometido sin su evento de auditoría.

#### Scenario: Cambio de producto

- **WHEN** un usuario autorizado modifica un producto
- **THEN** el sistema SHALL guardar actor, acción, entidad, valores anterior y posterior y fecha en la misma transacción

#### Scenario: Actor en operación autenticada

- **WHEN** un usuario autenticado realiza una mutación cubierta
- **THEN** el evento SHALL identificar a ese usuario como actor y SHALL NOT dejar el actor vacío ni sustituirlo por un valor genérico

#### Scenario: Actor en operación automática

- **WHEN** una mutación cubierta se realiza sin usuario autenticado
- **THEN** el evento SHALL identificar explícitamente un actor de sistema y SHALL NOT omitir el actor

#### Scenario: Fallo al registrar auditoría

- **WHEN** no se puede persistir el evento de auditoría de una mutación cubierta
- **THEN** el sistema SHALL revertir la mutación asociada

#### Scenario: No duplicar kardex

- **WHEN** una operación de inventario genera movimiento y entradas de kardex
- **THEN** la auditoría SHALL registrar el cambio de negocio sin crear un segundo movimiento ni duplicar sus filas de kardex

#### Scenario: Cambio efectivo de reserva de stock

- **WHEN** un ajuste cambia la cantidad reservada, con o sin cambio de la cantidad física
- **THEN** la bitácora SHALL mostrar la reserva anterior y posterior, el actor y la posición. SHALL permitir abrir un listado limitado a la posición exacta si sigue disponible para el rol. Un ajuste sin cambio de reserva no genera este evento.

#### Scenario: Ampliar la lista de entidades admitidas

- **WHEN** se prepara una base de datos con eventos de auditoría existentes para registrar reservas
- **THEN** la migración MUST conservar los registros de auditoría y permitir la entidad `stock` junto con los valores admitidos previamente.
