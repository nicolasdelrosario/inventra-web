## ADDED Requirements

### Requirement: Rastrear variantes con existencias por almacén

El resumen SHALL contar las variantes con cantidad física positiva entre las posiciones válidas de la empresa activa. La cifra SHALL enlazar al reporte Por almacén con el almacén y ese saldo aplicados si la persona tiene permiso de Reportes. Stock actual y Por almacén SHALL admitir el filtro de existencias físicas en la tabla, paginación y CSV.

#### Scenario: Investigar la cifra de un almacén

- **WHEN** una persona autorizada abre el reporte desde la cifra del almacén
- **THEN** la consulta SHALL incluir únicamente las posiciones de ese almacén con cantidad física mayor que cero y una relación válida entre producto y variante. El conjunto de variantes SHALL coincidir con el que se contó en el resumen
- **AND** la consulta SHALL incluir el stock positivo reservado o vencido. El filtro se basa en stock físico

#### Scenario: Cambiar, paginar o exportar los filtros

- **WHEN** se aplica el filtro «Con existencias físicas» en Stock actual o Por almacén
- **THEN** la tabla y el CSV conservan ese filtro junto a producto y almacén. El selector permanece visible en los reportes por posición y la consulta general incluye saldos agotados

#### Scenario: Referencia histórica inválida o falta de permiso

- **WHEN** una posición tiene una referencia de producto, variante o almacén inválida o ajena
- **THEN** el conteo, la tabla y su CSV MUST excluir la posición sin exponer datos ajenos
- **AND** el resumen SHALL mostrar la cifra sin enlace a quienes puedan consultarla y carezcan de permiso de Reportes
