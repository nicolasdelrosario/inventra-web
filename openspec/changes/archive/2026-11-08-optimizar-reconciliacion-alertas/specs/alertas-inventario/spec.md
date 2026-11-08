## MODIFIED Requirements

### Requirement: Notificaciones internas de alertas

El sistema SHALL permitir consultar notificaciones internas de alertas y marcarlas como leídas por usuario, sin enviar mensajes a servicios externos. Una misma condición SHALL producir como máximo una alerta activa por empresa. El recálculo SHALL actualizar o resolver alertas activas y SHALL crear una nueva alerta si la condición reaparece después de resolverse; el estado de lectura por usuario SHALL persistir al recalcular. La reconciliación SHALL preservar esos resultados con operaciones idempotentes y sin consultas individuales por cada condición candidata.

#### Scenario: Recalcular una condición activa
- **WHEN** se recalcula una condición que ya tiene una alerta activa
- **THEN** el sistema SHALL conservar una sola alerta activa para esa condición sin reiniciar su lectura personal

#### Scenario: Marcar como leída
- **WHEN** un usuario autorizado marca una notificación de su empresa como leída
- **THEN** el sistema SHALL persistir la lectura solo para ese usuario, sin alterar el inventario

#### Scenario: Recálculo idempotente
- **WHEN** se recalcula una condición que ya tiene una alerta activa
- **THEN** el sistema SHALL conservar una sola alerta activa para esa condición

#### Scenario: Usuario sin acceso a notificación ajena
- **WHEN** un usuario intenta consultar o modificar una notificación de otra empresa
- **THEN** el servidor SHALL denegar la operación sin exponer su contenido

#### Scenario: Reaparece condición resuelta
- **WHEN** una condición previamente resuelta vuelve a estar presente
- **THEN** el sistema SHALL reactivar la condición y reiniciar los estados de lectura personal, de modo que cada usuario vuelva a verla como no leída

#### Scenario: Reconciliación repetida
- **WHEN** se reconcilia más de una vez el mismo conjunto de condiciones
- **THEN** el sistema SHALL producir el mismo conjunto de alertas activas, sin duplicados ni cambios espurios de lectura personal

#### Scenario: Lectura aislada por usuario
- **WHEN** dos usuarios del mismo tenant consultan una alerta y solo uno la marca como leída
- **THEN** el sistema SHALL mostrar el estado leído únicamente a ese usuario

#### Scenario: Aislamiento entre tenants
- **WHEN** se reconcilian o consultan alertas en un tenant mientras otro tenant tiene condiciones coincidentes
- **THEN** el sistema SHALL leer y modificar únicamente registros del tenant activo

### Requirement: Reconciliación al consultar superficies

El sistema SHALL reconciliar alertas al abrir las superficies de alertas, notificaciones o dashboard. No SHALL requerir un job programado ni un proveedor externo. La reconciliación SHALL procesar el conjunto íntegro de candidatos observados y reducir las consultas por candidato, manteniendo atomicidad y exclusión mutua por empresa durante la reconciliación.

#### Scenario: Recalcular al abrir alertas
- **WHEN** un usuario autorizado abre alertas, notificaciones o dashboard
- **THEN** el sistema SHALL reconciliar las condiciones observadas para su empresa; cambios de inventario concurrentes se reflejarán en la siguiente consulta

#### Scenario: Lecturas concurrentes en una empresa
- **WHEN** varias lecturas del mismo tenant solicitan reconciliación simultáneamente
- **THEN** el sistema SHALL serializar las reconciliaciones de ese tenant y SHALL mantener un resultado íntegro e idempotente

#### Scenario: Volumen reproducible
- **WHEN** se compara la reconciliación con un conjunto determinista documentado de condiciones y tenant
- **THEN** la verificación SHALL informar volumen y número de consultas antes/después, sin afirmar un umbral de duración no medido
