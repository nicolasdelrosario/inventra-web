## ADDED Requirements

### Requirement: Elegibilidad del ajuste directo desde una posición de stock

Control de stock SHALL ofrecer el ajuste directo por fila únicamente para una posición con referencias válidas, sin seguimiento por lotes y con permiso de ajuste.

#### Scenario: Posición sin seguimiento por lotes

- **WHEN** una persona con permiso para ajustar abre el menú de una posición válida sin seguimiento por lotes
- **THEN** la fila SHALL ofrecer «Ajustar».

#### Scenario: Posición con seguimiento por lotes

- **WHEN** una persona con permiso para ajustar consulta una posición con seguimiento por lotes
- **THEN** la fila SHALL omitir «Ajustar», conservar las demás acciones autorizadas y omitir el menú si carece de acciones disponibles.
