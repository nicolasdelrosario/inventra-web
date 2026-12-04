# Proposal

## Why

«Stock actual» y «Por almacén» muestran las mismas cantidades físicas. Para conocer la reserva y el saldo transferible, hoy es necesario contrastar el reporte con Control de stock.

## What Changes

- Mostrar cantidad física, reservada y transferible por posición en «Stock actual» y su CSV.
- Calcular el saldo transferible con las reservas y lotes vigentes, igual que en Control de stock.
- Compartir la consulta de posiciones con «Por almacén».

## Capabilities

### Modified Capabilities

- `dashboard-y-reportes` incorpora los saldos por posición en el reporte de stock actual.

## Impact

La descarga de «Stock actual» incorpora `reservedQuantity` y `available` al final del encabezado. Las pruebas cubren ambos saldos, posiciones en varios almacenes y reportes filtrados.
