## ADDED Requirements

### Requirement: Valoración solo tras acuerdo explícito
El sistema SHALL continuar omitiendo la métrica de valor de inventario mientras no exista acuerdo expreso sobre método, datos de costo, tratamiento histórico y alcance. Esta propuesta no autoriza implementarla. Cualquier cambio condicional a ese acuerdo SHALL reemplazar explícitamente el requisito vigente de omitir la métrica mediante revisión de la especificación principal antes de implementar.

#### Scenario: Sin acuerdo de método
- **WHEN** se consulta el dashboard o un reporte antes del acuerdo expreso
- **THEN** el sistema SHALL omitir valor monetario y SHALL NOT presentar una valoración arbitraria.

#### Scenario: Aislamiento y permiso de la futura valoración
- **WHEN** se evalúe una valoración para un usuario sin permiso o con referencias de otro tenant
- **THEN** cualquier diseño futuro SHALL denegar o excluir datos ajenos sin revelarlos; esta propuesta no concede permisos ni cambia acceso.

#### Scenario: Integridad de cantidades
- **WHEN** se evalúe una fórmula de valoración
- **THEN** la propuesta SHALL identificar cómo se relacionan costos y existencias con operaciones/lotes/kardex sin alterar cantidades ni historial.

#### Scenario: Salida con costo superior al saldo monetario
- **WHEN** se evalúa una salida cuyo costo registrado excede el saldo monetario previo, como una entrada de 100 céntimos seguida de una salida de 200
- **THEN** el acuerdo SHALL establecer el tratamiento del saldo negativo, su coherencia con kardex y las pruebas necesarias antes de cambiar el comportamiento vigente.

#### Scenario: Decisiones bloqueantes
- **WHEN** se prepare una decisión de valoración
- **THEN** se SHALL resolver explícitamente método de costeo (p. ej. promedio/FIFO u otro), origen y vigencia de costos, inventario legado sin costo, devoluciones/ajustes, momento de cálculo, precisión y redondeo en céntimos, y si se requiere valoración histórica; ninguna opción se considera decidida aquí.
