# Proposal

## Why

Al detectar una diferencia en un reporte, el usuario tiene que buscar la posición de stock o el movimiento en otra pantalla. Un producto puede aparecer en varios almacenes y un mismo movimiento puede generar varias filas.

## What Changes

- Abrir la posición exacta desde los reportes de stock actual y por almacén, y las posiciones del producto desde stock bajo.
- Abrir el movimiento de origen desde su referencia en el reporte de movimientos, incluso si la referencia está vacía.
- Aplicar los permisos de lectura del destino y conservar las columnas de exportación vigentes.

## Capabilities

### Modified Capabilities

- `dashboard-y-reportes` incorpora navegación a los registros que respaldan las filas de los reportes.

## Impact

Se añaden enlaces en las celdas de producto o referencia. Los destinos usan los listados y la ficha de movimiento existentes. La aceptación incluye movimientos con varias filas o sin referencia y productos presentes en varios almacenes.
