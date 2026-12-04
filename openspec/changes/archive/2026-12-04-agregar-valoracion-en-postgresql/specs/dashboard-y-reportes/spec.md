## ADDED Requirements

### Requirement: Agregación de la valoración de existencias actuales

La valoración interna SHALL agregar únicamente las posiciones con stock positivo de la empresa activa. La consulta SHALL devolver el total exacto y el estado de completitud como un resumen. La pantalla SHALL explicar la causa del estado incompleto.

#### Scenario: Existencias agotadas con valor residual histórico

- **WHEN** una posición sin stock conserva un importe en su historial
- **THEN** la posición no aporta importe al valor actual y el total es cero si la empresa carece de stock positivo

#### Scenario: Posición positiva con historial insuficiente

- **WHEN** una posición positiva carece de costo conocido o su saldo de Kardex vigente no coincide con las existencias
- **THEN** la interfaz muestra la valoración incompleta y explica la falta de respaldo del total

#### Scenario: Total superior al rango de un asiento

- **WHEN** la suma de posiciones correctamente valorizadas supera el rango de un importe individual de Kardex
- **THEN** el total de la empresa se presenta en soles con sus dos decimales exactos
