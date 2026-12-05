## MODIFIED Requirements

### Requirement: Orden total y saldos consecutivos

El sistema MUST persistir una secuencia monotónica por empresa, producto, variante y almacén. MUST incrementarla y asignarla en la sección serializada que actualiza el saldo y registra el asiento, dentro de la misma transacción. El balance y el orden predeterminado MUST seguir la secuencia de cada posición. La tabla SHALL identificar «Secuencia por posición» como orden predeterminado y permitir ordenar por la fecha registrada.

#### Scenario: Varias partidas de la misma clave en una transacción

- **WHEN** una transacción procesa varias partidas que modifican la misma clave de inventario
- **THEN** cada evento MUST recibir secuencia estrictamente creciente en el orden serializado de actualización y cada balance MUST partir del balance del evento anterior

#### Scenario: Transacciones concurrentes con timestamps distintos

- **WHEN** transacciones concurrentes modifican la misma clave y su orden por `createdAt` difiere del orden serializado en que actualizan el saldo
- **THEN** el orden por secuencia y los balances MUST seguir la secuencia monotónica asignada durante las actualizaciones serializadas, independientemente de timestamps o UUID

#### Scenario: Lecturas repetidas

- **WHEN** se consulta el historial sin cambios de datos
- **THEN** el sistema MUST devolver los eventos en el mismo orden total

#### Scenario: Vista que combina varias claves

- **WHEN** una consulta combina eventos de productos, variantes o almacenes distintos y usa el orden por secuencia
- **THEN** el historial MUST agrupar las filas por posición y aplicar la dirección de la secuencia dentro de cada grupo. Cada evento MUST conservar e identificar su secuencia por clave, y la presentación MUST NOT afirmar que dichas secuencias comparan el orden global entre claves

#### Scenario: Historial anterior sin secuencia

- **WHEN** se despliega la secuencia para eventos nuevos y hay registros históricos sin número de secuencia
- **THEN** el sistema MUST dejar esos registros sin orden inventado ni recomputación de saldos y MUST limitarse a diagnóstico o plan de migración sujeto a aprobación explícita

#### Scenario: Historial mixto antes y después del despliegue

- **WHEN** una consulta incluye registros históricos sin secuencia y eventos nuevos con secuencia
- **THEN** el sistema MUST identificar los registros sin secuencia como históricos no ordenados por el nuevo criterio y MUST NOT presentarlos como si compartieran una secuencia reconstruida. Al ordenar por secuencia, los registros previos quedan al final de su posición

#### Scenario: Ordenar por fecha en una consulta autorizada

- **WHEN** una persona elige «Fecha» como criterio principal, incluso si el orden de las fechas difiere del orden de las secuencias
- **THEN** la tabla y el CSV SHALL ordenar por la fecha registrada y aplicar un desempate estable entre páginas. Los ámbitos, filtros, permisos, secuencias y saldos MUST conservarse
