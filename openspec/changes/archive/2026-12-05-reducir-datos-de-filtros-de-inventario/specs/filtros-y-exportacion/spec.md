## ADDED Requirements

### Requirement: Referencias ligeras en los filtros de inventario

Los selectores de Control de stock, Lotes y Kardex SHALL recibir el identificador, nombre y SKU de los productos de la empresa activa. Las opciones de almacén de esas tablas y Movimientos SHALL recibir identificador y nombre. Las opciones SHALL ordenarse por nombre con desempate estable y los filtros SHALL aplicarse por identificador.

#### Scenario: Abrir un listado con un catálogo grande

- **WHEN** la persona abre un listado de inventario
- **THEN** el conjunto de opciones SHALL omitir el resto de los campos de producto y almacén. Los datos de las filas visibles SHALL seguir disponibles según el listado.

#### Scenario: Elegibilidad de los filtros

- **WHEN** la empresa tiene productos o almacenes inactivos
- **THEN** el selector de productos SHALL mostrar los activos. El selector de almacenes SHALL conservar los inactivos disponibles para la consulta histórica.

#### Scenario: Buscar y seleccionar una referencia por nombre o SKU

- **WHEN** la persona escribe el nombre de una referencia o el SKU de un producto en un filtro básico o avanzado
- **THEN** el selector SHALL mostrar las opciones coincidentes y el listado y el CSV SHALL aplicar los identificadores elegidos.
