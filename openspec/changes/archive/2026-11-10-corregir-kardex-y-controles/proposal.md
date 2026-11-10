# Proposal

## Why

La auditoría poblada detectó cantidades y costos de kardex representados como guiones y controles sin nombres accesibles en tablas de inventario.

## What Changes

- Mostrar en kardex las cantidades y costos reales devueltos por el servicio y conservar filtrado, orden y exportación coherentes.
- Etiquetar accesiblemente el selector de filas por página y las acciones de fila de stock y lotes.
- Aceptación: con una entrada sintética de 10 unidades y costo total 1250 céntimos la vista y exportación muestran los valores correctos; los controles se identifican por nombre accesible.
- Fuera de alcance: modificar datos, saldos, lógica de inventario, permisos o política de valoración.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `kardex-e-historial`: precisar la lectura fiel de valores registrados.

## Impact

- Columnas de kardex y controles de tablas compartidas, stock y lotes; pruebas focalizadas. Sin migraciones ni dependencias.
