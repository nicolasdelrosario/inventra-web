## ADDED Requirements

### Requirement: Consultar los lotes de una posición de stock

Control de stock SHALL enlazar los lotes de una posición con seguimiento por lotes cuando la persona tiene permiso de lectura de lotes. La vista SHALL identificar el alcance y ofrecer volver al listado general. Si la posición está disponible para la persona, SHALL mostrar el producto, la variante y el almacén y ofrecer volver a esa posición de stock.

#### Scenario: Abrir una posición con lotes

- **WHEN** una persona autorizada abre «Ver lotes» desde Control de stock
- **THEN** el listado SHALL incluir únicamente los lotes del producto, variante y almacén de esa posición en la empresa activa, incluidos los agotados y vencidos.

#### Scenario: Filtrar o exportar desde la posición

- **WHEN** la persona filtra, cambia de modo, pagina o exporta los lotes de una posición
- **THEN** la tabla, el conteo y el CSV MUST conservar el alcance de esa posición.

#### Scenario: Posición inválida, desconocida o de otra empresa

- **WHEN** la posición indicada no está disponible en la empresa activa
- **THEN** el listado y el CSV MUST devolver cero coincidencias y omitir los datos de la posición.
