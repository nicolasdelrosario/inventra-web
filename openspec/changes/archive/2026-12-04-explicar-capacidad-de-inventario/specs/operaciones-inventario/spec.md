# Spec Delta

## ADDED Requirements

### Requirement: Capacidad de saldo al ingresar existencias

Una entrada, una transferencia o una recepción SHALL respetar el saldo máximo de 2 147 483 647 unidades por posición y por lote. El sistema SHALL comprobar el saldo bajo los bloqueos de inventario y sumar todas las partidas dirigidas a la misma posición. El rechazo SHALL conservar el inventario, los lotes, los movimientos, el Kardex y el estado de recepción.

#### Scenario: Varias partidas exceden la capacidad de destino

- **WHEN** la cantidad total para un producto y variante excede las unidades adicionales que caben en el destino
- **THEN** el servidor SHALL devolver `409` con la identificación de la partida, el almacén y la capacidad disponible antes de la operación. El formulario SHALL conservar los datos de la solicitud para su corrección

#### Scenario: Transferir o recibir hasta el límite exacto

- **WHEN** las unidades ingresadas caben exactamente en el saldo de destino
- **THEN** el sistema SHALL registrar la operación y sus saldos si se cumplen las demás reglas de inventario

#### Scenario: El aviso de recepción queda fuera del área visible

- **WHEN** la recepción se rechaza y el mensaje queda fuera de la pantalla
- **THEN** el formulario SHALL llevar el aviso al área visible y conservar la cantidad para corregirla

#### Scenario: Lote histórico con saldo al límite

- **WHEN** el saldo de la posición admite la cantidad pero el lote seleccionado la rechaza por su límite
- **THEN** el servidor SHALL devolver `409`, identificar el lote y conservar los datos de la operación
