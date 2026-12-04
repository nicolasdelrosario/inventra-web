## ADDED Requirements

### Requirement: Lectura acotada durante la reconciliación

La reconciliación SHALL recuperar de PostgreSQL los productos por debajo de su mínimo global y los lotes con saldo que estén vencidos o dentro de la ventana de vencimiento. SHALL leer los antecedentes activos y aquellos cuya condición reaparece en la empresa activa.

#### Scenario: Reconciliar con antecedentes resueltos y condiciones vigentes

- **WHEN** hay alertas activas sin condición vigente, condiciones que reaparecen y antecedentes resueltos ajenos a las condiciones observadas
- **THEN** las primeras se resuelven, las que reaparecen se reactivan con lecturas reiniciadas y los demás antecedentes se conservan sin cargarse en la reconciliación

#### Scenario: Fechas y umbrales en el borde del conjunto de alertas

- **WHEN** un producto alcanza su mínimo o un lote con saldo está al final del día 30 o al comienzo del día 31
- **THEN** se omite el producto que alcanza el mínimo, se incluye el lote del día 30 y se omite el del día 31
