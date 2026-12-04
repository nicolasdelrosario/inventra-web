## ADDED Requirements

### Requirement: Fechas compatibles al reutilizar un lote de destino

Las transferencias SHALL reutilizar un lote del mismo número, producto y variante en el almacén de destino únicamente cuando sus días registrados de fabricación y vencimiento coinciden con los del origen. Una fecha ausente SHALL coincidir solo con otra ausente.

#### Scenario: Fechas incompatibles en el destino
- **WHEN** una transferencia explícita o automática encuentra un lote con el mismo número en destino y alguna fecha no coincide con la de origen
- **THEN** el servidor SHALL devolver un conflicto que identifique el lote y conservar las cantidades, fechas e historial de ambos almacenes

#### Scenario: Horas distintas en el mismo día
- **WHEN** la hora guardada para una de las fechas difiere pero corresponde al mismo día UTC en origen y destino
- **THEN** la transferencia SHALL conservar las fechas registradas y actualizar ambas ubicaciones con sus referencias al Kardex

#### Scenario: Alta y transferencia concurrentes hacia el mismo lote
- **WHEN** un alta manual y una transferencia intentan crear el mismo lote en destino
- **THEN** las escrituras SHALL serializarse por producto sin interbloqueo y conservar un único lote en destino con las fechas verificadas
