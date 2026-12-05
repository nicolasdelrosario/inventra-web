## ADDED Requirements

### Requirement: Consultar Kardex desde las existencias

Control de stock y la vista de lotes de una posición SHALL ofrecer «Ver en Kardex» a quien tenga permiso de lectura de Kardex y pueda consultar una posición con referencias válidas. El destino SHALL quedar limitado a esa posición.

#### Scenario: Investigar una posición desde stock o lotes

- **WHEN** una persona autorizada activa «Ver en Kardex» desde la fila de stock o los lotes de la posición
- **THEN** el historial SHALL conservar el producto, la variante y el almacén de la posición al aplicar filtros y al exportar.

#### Scenario: Sin permiso o con referencias inválidas

- **WHEN** falta el permiso de Kardex o alguna referencia de la posición no se puede comprobar en su empresa
- **THEN** la vista SHALL omitir el enlace al historial.
