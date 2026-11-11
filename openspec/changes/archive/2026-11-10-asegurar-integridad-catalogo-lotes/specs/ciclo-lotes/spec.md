## MODIFIED Requirements

### Requirement: Lote válido por ámbito y producto
El sistema MUST asegurar que un lote usado en una operación corresponde al mismo tenant, producto, variante y almacén de esa operación. Para productos configurados con lotes, toda operación que afecte existencias MUST identificar lote explícitamente; el sistema MUST NOT seleccionar un lote automáticamente. El cambio de configuración de `hasLots` MUST preservar la coherencia entre lotes y existencias: no se permitirá una transición que deje existencias sin representación compatible. La comprobación del saldo y la persistencia del cambio MUST ser atómicas frente a operaciones concurrentes de inventario y configuración.

#### Scenario: Movimiento de producto con lotes sin lote
- **WHEN** se intenta ingresar, retirar o transferir existencias de un producto `hasLots` sin lote identificado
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
