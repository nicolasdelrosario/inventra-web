## ADDED Requirements

### Requirement: Filtrado por fecha registrada de lote

Los filtros de fabricación y vencimiento MUST comparar el día UTC registrado del lote con el día seleccionado y MUST usar la misma condición para el listado y su CSV. Los operadores de extremos inclusivos y los rangos MUST incluir todo el día indicado. Los filtros relativos que usan un desfase MUST tomar como referencia el día civil actual de Lima.

#### Scenario: Rango de un día

- **WHEN** una persona filtra la fabricación o el vencimiento por un solo día desde una zona horaria diferente
- **THEN** la lista y el CSV incluyen los lotes de ese día hasta el último instante previo a la medianoche UTC siguiente

#### Scenario: Antes o después de un día

- **WHEN** el operador es antes de o después de un día indicado
- **THEN** el sistema excluye del resultado los lotes registrados dentro de ese día

#### Scenario: Fecha de creación en distintas zonas horarias

- **WHEN** el servidor y el navegador muestran la tabla desde zonas horarias distintas
- **THEN** ambos presentan el día de creación del lote en `America/Lima`
