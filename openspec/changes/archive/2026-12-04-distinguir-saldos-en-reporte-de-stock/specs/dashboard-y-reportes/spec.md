## ADDED Requirements

### Requirement: Saldos por posición en Stock actual

«Stock actual» SHALL mostrar la cantidad física, la cantidad reservada y el saldo transferible por producto, variante y almacén. El saldo transferible SHALL seguir la misma regla de reservas y lotes vigentes que Control de stock. La tabla y el CSV SHALL identificar los tres valores y respetar los filtros autorizados.

#### Scenario: Reservas y existencias vencidas
- **WHEN** se consulta una posición con reservas o lotes vencidos
- **THEN** la cantidad física y la reservada SHALL conservarse y el saldo transferible SHALL coincidir con el de Control de stock

#### Scenario: Descargar el reporte filtrado
- **WHEN** se descarga «Stock actual» con filtros válidos
- **THEN** el CSV SHALL conservar los encabezados anteriores, añadir `reservedQuantity` y `available`, y contener los mismos valores y filas que la tabla
