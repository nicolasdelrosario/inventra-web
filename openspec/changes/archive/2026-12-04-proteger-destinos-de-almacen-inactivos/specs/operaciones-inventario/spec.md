# Spec Delta

## ADDED Requirements

### Requirement: Destinos activos para nuevas entradas y transferencias

El servidor MUST exigir un almacén destino activo de la empresa al registrar una entrada o transferencia nueva y comprobar el estado vigente dentro de la transacción. La desactivación SHALL conservar las consultas, los ajustes de conteo y la posibilidad de retirar existencias mediante salidas o traslados desde ese almacén.

#### Scenario: Intento de ingresar existencias a un almacén inactivo
- **WHEN** se selecciona o se envía como destino de una entrada o transferencia un almacén inactivo
- **THEN** el selector SHALL indicar que está inactivo y el servidor MUST rechazar la solicitud sin cambiar partidas, existencias, lotes ni kardex

#### Scenario: Desactivación mientras se prepara un movimiento
- **WHEN** el almacén destino se desactiva después de iniciar el formulario
- **THEN** la hoja SHALL conservar el borrador, informar del conflicto y permitir elegir un destino activo

#### Scenario: Retirar existencias de un almacén inactivo
- **WHEN** una salida o transferencia válida parte de un almacén inactivo
- **THEN** el sistema SHALL permitir retirar el saldo conforme a las reglas vigentes y exigir un destino activo para la transferencia
