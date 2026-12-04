## ADDED Requirements

### Requirement: Totales de inventario exactos

El sistema MUST calcular y mostrar las cantidades agregadas de inventario sin imponer al total el rango de una fila individual. El CSV MUST conservar el mismo total exacto y las alertas MUST seguir comparando el stock con el mínimo global.

#### Scenario: Total superior al rango de una fila

- **WHEN** las existencias o movimientos válidos de un tenant suman más de 2 147 483 647 unidades
- **THEN** el Resumen, Reportes y CSV conservan los totales aplicables sin afectar las consultas de alertas ni los datos de otra empresa
