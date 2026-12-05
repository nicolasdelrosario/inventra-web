## Why

La tabla de Kardex indica que está ordenada por fecha cuando en realidad agrupa los asientos por posición y aplica la secuencia de cada una. Elegir el orden ascendente o descendente en «Fecha» tampoco produce un orden cronológico cuando es el único criterio.

## What Changes

- Identificar la secuencia por posición como el orden predeterminado y permitir seleccionarla explícitamente.
- Aplicar la fecha del asiento cuando se solicita orden cronológico, con desempate estable en la tabla, la paginación y el CSV.
- Mantener los ámbitos de producto, lote y movimiento y los filtros de la consulta. Los saldos registrados, las secuencias y el esquema quedan fuera del cambio.

## Capabilities

### Modified Capabilities

- `kardex-e-historial` distingue el orden de presentación de la secuencia que fija los saldos.

## Impact

Consulta y columnas de Kardex, exportación de resultados y pruebas de historial.
