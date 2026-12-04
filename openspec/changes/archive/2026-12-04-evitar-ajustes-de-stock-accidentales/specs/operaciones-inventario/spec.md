## MODIFIED Requirements

### Requirement: Cambios de stock trazables y atómicos

El sistema MUST registrar todo ajuste, entrada, salida o transferencia que cambie existencias mediante movimiento y partidas, actualizar stock y kardex en una única transacción, y actualizar lotes cuando sean aplicables. Un fallo de cualquiera de esos pasos MUST revertir el conjunto.

#### Scenario: Fallo parcial en una operación

- **WHEN** falla una escritura de stock, partida, lote o kardex durante una operación
- **THEN** el sistema MUST revertir todas las escrituras de esa operación y conservar los saldos previos

#### Scenario: Ajuste manual

- **WHEN** una persona autorizada confirma un ajuste de inventario
- **THEN** el sistema MUST conservar el saldo anterior en el historial y registrar movimiento, delta resultante y nuevo saldo de forma vinculada

#### Scenario: Ajuste sin cambio de saldo

- **WHEN** tanto la cantidad física como la reservada coinciden con el saldo existente
- **THEN** la hoja SHALL indicar que se requiere un cambio para ajustar y el servidor MUST devolver el saldo actual sin actualizar la fila ni crear un movimiento o evento kardex vacío.

#### Scenario: Movimiento valorizado sobre stock legado sin balance monetario

- **WHEN** se intenta registrar una entrada, salida o transferencia con costo positivo para una clave que tiene stock físico pero no historial kardex
- **THEN** el sistema MUST rechazarla sin escrituras hasta que exista un saldo monetario inicial aprobado

## ADDED Requirements

### Requirement: Captura explícita de cantidades de ajuste

La hoja de ajuste SHALL distinguir un campo borrado del cero ingresado, validar las cantidades con las reglas de stock y mostrar el saldo resultante sin reservar antes de confirmar un cambio válido.

#### Scenario: Cantidad borrada o reserva incompatible

- **WHEN** se borra un campo de cantidad o se ingresa una cantidad incompatible con las reservas
- **THEN** la hoja SHALL conservar el valor editado, mostrar la causa junto al campo y evitar el envío. El cero explícito SHALL poder guardarse cuando respete las reglas de inventario.

#### Scenario: Cambio válido de cantidad o reservas

- **WHEN** el saldo final propuesto es válido y difiere del saldo consultado
- **THEN** la hoja SHALL mostrar la cantidad final sin reservar y permitir confirmar el ajuste.
