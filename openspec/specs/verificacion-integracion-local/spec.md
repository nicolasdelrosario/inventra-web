# Verificación de integración local Specification

## Purpose

Permite repetir las pruebas de integración de perfil y campos personalizados en PostgreSQL desechable, cerrar las conexiones y retirar los datos de cada ejecución.

## Requirements

### Requirement: Preparación de pruebas de perfil y campos personalizados

Las pruebas de integración de perfil y campos personalizados SHALL ejecutar sus casos con el esquema actual en una base PostgreSQL desechable validada. En una base vacía SHALL preparar el esquema automáticamente. En una base con tablas SHALL comprobar las tablas requeridas antes de crear datos de prueba.

#### Scenario: Ejecución local desde una base vacía
- **WHEN** se ejecutan los casos con la autorización explícita y la base de loopback esperada está vacía
- **THEN** ambas pruebas SHALL crear el esquema, ejecutar sus comprobaciones y cerrar las conexiones al terminar

#### Scenario: Base no compatible o aserción fallida
- **WHEN** la base ya tiene un esquema incompatible o una comprobación falla durante una prueba
- **THEN** el proceso SHALL terminar con el error, cerrar las conexiones y limitar la limpieza a los registros creados por el caso

### Requirement: Ejecución concurrente de las suites multiempresa

Las suites de inventario, compras, alertas y filtros SHALL poder compartir la base desechable `tenant_test` en paralelo. La preparación del esquema MUST coordinarse entre procesos. Los fallos inducidos por una suite MUST limitarse a sus propios datos de prueba.

#### Scenario: Preparar una base vacía en paralelo
- **WHEN** varias suites autorizadas inician en la misma base desechable vacía
- **THEN** el esquema SHALL quedar disponible una sola vez y cada suite SHALL validar y usar las tablas que requiere.

#### Scenario: Comprobar una reversión durante otra suite
- **WHEN** se induce un fallo de Kardex en una posición de prueba mientras otra suite registra inventario
- **THEN** el efecto del fallo MUST limitarse a esa posición. La operación fallida SHALL revertir existencias, partidas, movimientos y secuencia de Kardex.

### Requirement: Configuración independiente de bases de integración

La suite local SHALL permitir configurar en una misma ejecución las bases PostgreSQL de Acceso, Recuperación HTTP y las suites multiempresa. Cada grupo MUST conservar las comprobaciones de la base desechable que requiere.

#### Scenario: Ejecutar en conjunto con bases independientes

- **WHEN** se configuran las variables específicas de Acceso y Recuperación HTTP junto con la base multiempresa
- **THEN** cada grupo SHALL usar la base que le corresponde y comprobarla antes de preparar el esquema.

#### Scenario: Ejecutar una suite focalizada con la variable heredada

- **WHEN** se ejecuta únicamente una suite de Acceso o Recuperación HTTP con una configuración válida en `TEST_DATABASE_URL` y sin su variable específica
- **THEN** la suite SHALL usar la variable heredada y aplicar sus mismos controles.
