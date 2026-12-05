## ADDED Requirements

### Requirement: Configuración independiente de bases de integración

La suite local SHALL permitir configurar en una misma ejecución las bases PostgreSQL de Acceso, Recuperación HTTP y las suites multiempresa. Cada grupo MUST conservar las comprobaciones de la base desechable que requiere.

#### Scenario: Ejecutar en conjunto con bases independientes

- **WHEN** se configuran las variables específicas de Acceso y Recuperación HTTP junto con la base multiempresa
- **THEN** cada grupo SHALL usar la base que le corresponde y comprobarla antes de preparar el esquema.

#### Scenario: Ejecutar una suite focalizada con la variable heredada

- **WHEN** se ejecuta únicamente una suite de Acceso o Recuperación HTTP con una configuración válida en `TEST_DATABASE_URL` y sin su variable específica
- **THEN** la suite SHALL usar la variable heredada y aplicar sus mismos controles.
