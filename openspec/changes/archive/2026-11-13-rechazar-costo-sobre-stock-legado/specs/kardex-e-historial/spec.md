# Spec Delta

## MODIFIED Requirements

### Requirement: Valores en céntimos sin imponer valoración
El sistema MUST conservar importes en céntimos y exigir coherencia aritmética del importe registrado por cada evento y balance asociado. La especificación MUST NOT imponer FIFO, costo promedio u otra política de valoración no acordada.

#### Scenario: Movimiento con importe conocido
- **WHEN** una partida se registra con costo unitario en céntimos
- **THEN** el importe total del evento MUST ser cantidad por costo unitario y el balance de valor MUST ser consistente con el evento según el criterio de valoración vigente

#### Scenario: No existe costo provisto
- **WHEN** una operación no incluye costo
- **THEN** el historial MUST representar esa ausencia según el comportamiento explícito del dominio y MUST NOT inferir un método contable

#### Scenario: Costo positivo con historial legado sin secuencia
- **WHEN** se intenta registrar un evento con costo positivo para una clave que tiene historial sin secuencia y saldo positivo sin valor monetario aprobado
- **THEN** el sistema MUST rechazar el evento sin modificar saldos hasta que exista un saldo monetario inicial aprobado

#### Scenario: Entrada con costo sobre stock legado
- **WHEN** se registra una entrada con costo positivo para una clave con saldo positivo e historial sin secuencia ni valor inicial aprobado
- **THEN** el sistema MUST rechazar la operación y revertir el movimiento, el stock y el kardex

#### Scenario: Salida con costo sobre stock legado
- **WHEN** se registra una salida con costo positivo para una clave con saldo positivo e historial sin secuencia ni valor inicial aprobado
- **THEN** el sistema MUST rechazar la operación y revertir el movimiento, el stock y el kardex
