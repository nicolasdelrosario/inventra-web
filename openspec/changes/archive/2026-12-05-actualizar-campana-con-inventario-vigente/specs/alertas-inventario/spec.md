## MODIFIED Requirements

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

#### Scenario: Consultar el contador con condiciones actualizadas

- **WHEN** una persona autorizada consulta el contador de la cabecera
- **THEN** el servicio SHALL reconciliar las condiciones de su empresa y contar las alertas activas sin leer del usuario dentro de la misma transacción. Un aviso resuelto SHALL quedar fuera del conteo y uno reactivado SHALL recuperar su estado sin leer.

#### Scenario: Guardar un cambio que afecta las alertas

- **WHEN** la interfaz confirma un movimiento, ajuste, transferencia, recepción o un cambio de producto o vencimiento que pueda afectar las condiciones
- **THEN** la campana SHALL consultar el contador actualizado desde la misma pantalla para las personas autorizadas. La confirmación de inventario SHALL ser independiente del resultado de esa consulta.
