## MODIFIED Requirements

### Requirement: Consulta de partidas del movimiento

El detalle de un movimiento SHALL ofrecer filtros de producto y lote con opciones de las partidas del movimiento completo. Los nombres y números SHALL incluir el SKU correspondiente cuando esté disponible para facilitar la identificación. El orden por producto y lote SHALL usar los nombres y números que muestra la tabla. La tabla SHALL distinguir un costo unitario cero de un costo ausente.

#### Scenario: Filtros a través de páginas

- **WHEN** una persona con permiso de lectura abre un movimiento con varias páginas de partidas o aplica un filtro
- **THEN** las opciones SHALL incluir productos y lotes de las partidas de ese movimiento en cualquier página y excluir los que solo aparecen en otros movimientos o en el catálogo

#### Scenario: Etiquetas largas en pantallas estrechas

- **WHEN** el nombre o número con su SKU supera el ancho de un selector
- **THEN** la opción SHALL ocupar las líneas necesarias para que se pueda leer completa y localizar por el texto visible

#### Scenario: Orden visible y exportación

- **WHEN** se ordenan las partidas por producto o lote
- **THEN** la tabla y la exportación de todos los resultados SHALL ordenar por el nombre del producto o el número del lote, con un desempate estable para paginar

#### Scenario: Costo unitario histórico

- **WHEN** una partida tiene costo cero y otra tiene costo ausente
- **THEN** la primera SHALL mostrar un importe de cero soles y la segunda SHALL mostrar un guion

#### Scenario: Límites de lectura

- **WHEN** se solicita un movimiento de otra empresa, falta permiso de lectura o una partida histórica apunta a datos de otra empresa
- **THEN** el sistema MUST aplicar los límites de permiso y empresa en el servidor y excluir las relaciones ajenas de las opciones

#### Scenario: Variantes con el mismo nombre

- **WHEN** dos partidas muestran variantes con el mismo nombre
- **THEN** la tabla y su CSV SHALL distinguirlas por el SKU registrado de cada variante. Una relación fuera del producto o la empresa autorizados MUST dejar vacío su SKU.
