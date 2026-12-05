## MODIFIED Requirements

### Requirement: Reconciliación al consultar superficies

El sistema SHALL reconciliar alertas al abrir las superficies de alertas, notificaciones o dashboard. No SHALL requerir un job programado ni un proveedor externo. La reconciliación SHALL procesar el conjunto íntegro de candidatos observados y reducir las consultas por candidato, manteniendo atomicidad y exclusión mutua por empresa durante la reconciliación.

#### Scenario: Recalcular al abrir alertas

- **WHEN** un usuario autorizado abre alertas, notificaciones o dashboard
- **THEN** el sistema SHALL reconciliar las condiciones observadas para su empresa; cambios de inventario concurrentes se reflejarán en la siguiente consulta

#### Scenario: Lecturas concurrentes en una empresa

- **WHEN** varias lecturas del mismo tenant solicitan reconciliación simultáneamente
- **THEN** el sistema SHALL serializar las reconciliaciones de ese tenant y SHALL mantener un resultado íntegro e idempotente

#### Scenario: Volumen reproducible

- **WHEN** se compara la reconciliación con un conjunto determinista documentado de condiciones y tenant
- **THEN** la verificación SHALL informar volumen y número de consultas antes/después, sin afirmar un umbral de duración no medido

#### Scenario: Baja concurrente de un producto o lote con una condición observada

- **WHEN** se retira un producto o lote después de observar su condición y antes de proteger su referencia para escribir el aviso
- **THEN** la reconciliación SHALL omitir la condición retirada y SHALL guardar los avisos restantes de la empresa
