## MODIFIED Requirements

### Requirement: Recepciones parciales y completas
El sistema SHALL acumular recepciones por partida sin permitir que la cantidad recibida acumulada exceda la ordenada. Cada recepción SHALL incluir una clave de idempotencia estable y un registro persistente de sus partidas. Una recepción aceptada SHALL generar una única operación de entrada de inventario, manteniendo coherencia de stock, lotes y kardex.

#### Scenario: Recepción parcial
- **WHEN** se registra una cantidad positiva inferior a la cantidad pendiente
- **THEN** el sistema SHALL actualizar el acumulado y el estado a `partial` sin exceder lo ordenado

#### Scenario: Recepción completa
- **WHEN** las recepciones acumuladas completan todas las partidas
- **THEN** el sistema SHALL marcar la orden `received` y reflejar una sola entrada por cantidad recibida en stock, lotes y kardex

#### Scenario: Sobre-recepción
- **WHEN** la recepción propuesta haría que una partida supere su cantidad ordenada
- **THEN** el sistema SHALL rechazarla sin modificar la orden ni el inventario

#### Scenario: Reintento concurrente de recepción
- **WHEN** se reintenta o compite concurrentemente el mismo registro de recepción
- **THEN** el sistema SHALL aplicar como máximo una vez el incremento de recibido y su operación de inventario

#### Scenario: Reintento con la misma clave y contenido
- **WHEN** se repite una recepción con la misma clave de idempotencia y el mismo contenido
- **THEN** el sistema SHALL devolver el resultado previamente registrado sin volver a incrementar cantidades ni inventario

#### Scenario: Reutilizar clave con contenido distinto
- **WHEN** se presenta una clave de idempotencia ya registrada con otra orden, partidas o cantidades diferentes
- **THEN** el sistema SHALL devolver `409` con código `PURCHASE_RECEIPT_KEY_REUSED` sin modificar la recepción ni el inventario

### Requirement: Recuperación de una recepción pendiente
El formulario SHALL permitir corregir un rechazo de validación confirmado de la primera solicitud. Ante un resultado indeterminado SHALL mantener las partidas y la clave de idempotencia para el reintento en la misma pestaña. Para una clave sin recepción previa, el servidor SHALL devolver `409` sin cambiar el inventario si la orden ya cerró o si el saldo de alguna partida resulta insuficiente.

#### Scenario: Primera solicitud rechazada por validación
- **WHEN** la primera solicitud de recepción recibe un rechazo de validación confirmado por el servicio
- **THEN** el formulario SHALL anunciar el error y mantener los valores editables para una nueva solicitud

#### Scenario: Recarga tras perder la respuesta
- **WHEN** la respuesta de recepción se pierde y se vuelve a abrir la orden en la misma pestaña con almacenamiento disponible
- **THEN** el formulario SHALL ofrecer la confirmación con las mismas partidas y clave de idempotencia, aunque la orden ya se haya completado, y SHALL reflejar el resultado sin duplicar el movimiento

#### Scenario: Conflicto definitivo al reintentar
- **WHEN** un reintento recibe `409` por saldo insuficiente, cierre de la orden o reutilización de la clave con otros datos
- **THEN** el formulario SHALL anunciar el motivo, actualizar el estado de la orden y permitir editar los datos recuperados si todavía quedan partidas elegibles. El siguiente envío SHALL usar una clave nueva.

#### Scenario: Reintento sin un resultado definitivo
- **WHEN** el servidor o la conexión no pueden confirmar el resultado de un reintento, la sesión cambió o el cuerpo de éxito no identifica la orden, la clave y el movimiento esperados
- **THEN** el formulario SHALL mantener las partidas y la clave para una confirmación posterior

#### Scenario: Confirmación con el movimiento registrado
- **WHEN** el servicio confirma una recepción inicial o un reintento con la orden, la clave y el movimiento correspondientes
- **THEN** el formulario SHALL anunciar el resultado, retirar la solicitud pendiente y enlazar el movimiento exacto si la sesión cuenta con `READ_MOVEMENT`.
