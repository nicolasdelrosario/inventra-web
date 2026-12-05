## ADDED Requirements

### Requirement: Ejecución concurrente de las suites multiempresa

Las suites de inventario, compras, alertas y filtros SHALL poder compartir la base desechable `tenant_test` en paralelo. La preparación del esquema MUST coordinarse entre procesos. Los fallos inducidos por una suite MUST limitarse a sus propios datos de prueba.

#### Scenario: Preparar una base vacía en paralelo
- **WHEN** varias suites autorizadas inician en la misma base desechable vacía
- **THEN** el esquema SHALL quedar disponible una sola vez y cada suite SHALL validar y usar las tablas que requiere.

#### Scenario: Comprobar una reversión durante otra suite
- **WHEN** se induce un fallo de Kardex en una posición de prueba mientras otra suite registra inventario
- **THEN** el efecto del fallo MUST limitarse a esa posición. La operación fallida SHALL revertir existencias, partidas, movimientos y secuencia de Kardex.
