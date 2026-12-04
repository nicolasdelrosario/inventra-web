## ADDED Requirements

### Requirement: Actualización de alertas activas

La reconciliación SHALL conservar la fila y la marca de actualización de una alerta activa cuando sus datos sigan iguales. SHALL actualizar la alerta cuando cambie la condición observada y conservar el estado de lectura por usuario mientras siga activa.

#### Scenario: Reconciliaciones sin cambios

- **WHEN** el servicio reconcilia varias veces un inventario sin cambios que mantiene sus alertas activas
- **THEN** las filas de alertas permanecen intactas y conservan su estado de lectura

#### Scenario: Cambia la cantidad de una condición activa

- **WHEN** el saldo de un producto cambia y sigue por debajo de su mínimo
- **THEN** el servicio actualiza la cantidad de la alerta con su mismo identificador, fecha de activación y estado de lectura
