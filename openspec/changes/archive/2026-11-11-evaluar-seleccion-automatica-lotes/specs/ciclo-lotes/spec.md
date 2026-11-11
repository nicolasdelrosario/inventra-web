## MODIFIED Requirements

### Requirement: Lote válido por ámbito y producto
El sistema MUST asegurar que un lote usado en una operación corresponde al mismo tenant, producto, variante y almacén de esa operación. Las entradas de productos configurados con lotes MUST identificarlo explícitamente. En salidas y transferencias, el sistema MUST permitir asignar lotes automáticamente cuando no se indique uno: FEFO entre lotes con fecha vigente y FIFO para lotes sin fecha, después de los fechados. Los lotes vencidos se excluyen; la fecha de hoy es válida durante el día calendario `America/Lima`. Empates se resuelven por `createdAt,id`. Una cantidad puede dividirse entre lotes consecutivos, creando una partida por lote. La selección explícita se conserva y la selección automática, movimientos, existencias y kardex MUST ser atómicos. La validación de tenant/producto/variante/almacén MUST mantenerse. El cambio de configuración de `hasLots` MUST preservar la coherencia entre lotes y existencias, con comprobación y actualización atómicas frente a operaciones concurrentes.

#### Scenario: Movimiento de producto con lotes sin lote
- **WHEN** se intenta ingresar existencias de un producto `hasLots` sin lote identificado
- **THEN** el sistema MUST rechazar la operación sin cambiar stock ni kardex

#### Scenario: Lote de otro almacén
- **WHEN** un ingreso usa un lote cuya ubicación no coincide con el almacén destino, o una salida/transferencia usa un lote cuya ubicación no coincide con el almacén origen
- **THEN** el sistema MUST rechazarla sin cambiar saldos ni referencias

#### Scenario: Lote ajeno al tenant o producto
- **WHEN** se presenta un lote de otra empresa, producto o variante
- **THEN** el sistema MUST rechazar la solicitud sin exponer datos ajenos

#### Scenario: Ajuste directo de stock para producto con lotes
- **WHEN** se solicita ajustar o transferir directamente stock de un producto `hasLots` sin una operación de movimiento con lote
- **THEN** el sistema MUST rechazar la operación y MUST NOT modificar stock ni saldo de lote

#### Scenario: Desactivar lotes con existencias
- **WHEN** se intenta desactivar `hasLots` mientras existe saldo positivo en uno o más lotes del producto
- **THEN** el sistema rechaza el cambio y conserva configuración y saldos

#### Scenario: Activar lotes con stock no asignado
- **WHEN** se intenta activar `hasLots` y existe stock positivo sin saldo de lote equivalente
- **THEN** el sistema rechaza el cambio sin modificar existencias ni historial

#### Scenario: Carrera entre cambio de configuración y movimiento
- **WHEN** una transición de `hasLots` y una operación de inventario concurrentes podrían producir saldos incompatibles
- **THEN** las operaciones se serializan o una falla íntegramente, de modo que no queda discrepancia entre stock y saldos de lote

#### Scenario: Lote de otro recurso o tenant
- **WHEN** una operación presenta un lote de otra empresa, producto, variante o almacén
- **THEN** el sistema rechaza la operación sin alterar saldos ni historial

#### Scenario: Salida sin lote explícito
- **WHEN** una persona autorizada crea una salida para un producto con lotes sin especificar lote
- **THEN** el servidor asigna saldo vigente FEFO/FIFO y crea partidas/Kardex por cada lote usado

#### Scenario: Transferencia con asignación automática
- **WHEN** se transfiere cantidad de un producto con lotes sin especificar lote
- **THEN** el servidor asigna desde el almacén de origen, crea en destino las filas de esos lotes y conserva fechas, costo y cantidades de cada fragmento

#### Scenario: Lotes vencidos o sin vencimiento
- **WHEN** se asigna automáticamente un producto con lotes
- **THEN** los vencidos no son elegibles, las fechas de hoy son válidas todo el día en `America/Lima`, y los lotes sin vencimiento siguen detrás de los fechados por FIFO

#### Scenario: Saldo distribuido en varios lotes
- **WHEN** el primer lote elegible no alcanza la cantidad solicitada, pero otros elegibles suman el saldo suficiente
- **THEN** el servidor reparte la cantidad en orden y registra una partida por lote

#### Scenario: Insuficiencia de saldo elegible
- **WHEN** los lotes no vencidos disponibles no alcanzan la cantidad solicitada
- **THEN** la transacción se rechaza y conserva stock, lotes, movimientos y Kardex sin cambios

#### Scenario: Tenant o almacén ajeno
- **WHEN** un usuario intenta usar una referencia de otro tenant o almacén
- **THEN** el servidor la rechaza sin revelar ni modificar datos ajenos
