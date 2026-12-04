# Spec Delta

## ADDED Requirements

### Requirement: Resumen personal y lectura en conjunto de notificaciones

El sistema SHALL mostrar a los usuarios con acceso a Notificaciones un contador de sus alertas activas sin leer en la empresa actual. SHALL actualizarlo después de reconciliar una superficie de alertas y después de una acción de lectura exitosa. Desde Notificaciones el usuario SHALL poder marcar como leídas todas las alertas de su empresa que estén activas al ejecutar la acción.

#### Scenario: Leer una alerta o confirmar todas

- **WHEN** un usuario autorizado marca como leída una alerta o las confirma todas desde Notificaciones
- **THEN** la lista y el contador SHALL reflejar el nuevo estado de lectura personal sin modificar inventario

#### Scenario: Reconciliación desde una superficie de alertas

- **WHEN** abrir el dashboard, Alertas o Notificaciones produce una nueva alerta o reactiva una condición resuelta
- **THEN** la campana SHALL reflejar las alertas activas sin leer, incluida la condición nueva o reactivada

#### Scenario: Alcance de la lectura colectiva

- **WHEN** el usuario confirma todas las lecturas incluso si ya había leído una parte o repite la acción
- **THEN** el sistema SHALL registrar una sola lectura por alerta activa y usuario, sin afectar a otros usuarios, otras empresas o alertas inactivas

#### Scenario: Acceso a las acciones de Notificaciones

- **WHEN** una persona carece de acceso a Notificaciones
- **THEN** la cabecera SHALL omitir la campana y el servidor SHALL denegar el conteo y la lectura en conjunto

## MODIFIED Requirements

### Requirement: Notificaciones internas de alertas

El sistema SHALL ofrecer notificaciones internas sin enviar mensajes externos y guardar la lectura por usuario. El recálculo SHALL actualizar, resolver o reactivar alertas de forma idempotente, con un máximo de una alerta activa por condición y empresa. SHALL conservar las lecturas mientras una alerta siga activa y reiniciarlas al reactivarla. El servicio SHALL mantener el aislamiento entre empresas.

#### Scenario: Marcar como leída

- **WHEN** un usuario autorizado marca una notificación de su empresa como leída
- **THEN** el sistema SHALL persistir la lectura solo para ese usuario, sin alterar el inventario

#### Scenario: Recálculo idempotente

- **WHEN** se recalcula una condición que ya tiene una alerta activa
- **THEN** el sistema SHALL conservar una sola alerta activa para esa condición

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

#### Scenario: Usuario sin acceso a notificación ajena

- **WHEN** un usuario intenta consultar o modificar una notificación de otra empresa
- **THEN** el servidor SHALL denegar la operación sin exponer su contenido
