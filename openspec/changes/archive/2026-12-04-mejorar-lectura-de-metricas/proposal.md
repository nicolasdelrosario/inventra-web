# Proposal

## Why

Las barras del resumen quedan separadas de sus fechas y almacenes. Para interpretar cada barra hay que buscar la fila correspondiente. En el reporte de movimientos, los campos de fecha no identifican el calendario UTC antes de aplicar el filtro.

## What Changes

- Presentar las unidades por día y las variantes por almacén en tablas con barras alineadas con sus etiquetas y valores exactos. Verificar lectura y ajuste en móvil.
- Identificar UTC en los filtros de fecha del reporte de movimientos y mantener la coincidencia de sus fechas con el resumen.
- Consultar las métricas independientes en paralelo y contar los productos con stock bajo en PostgreSQL. Verificar resultados y permisos existentes.
- Mantener fuera de alcance los cambios de calendario, de reglas de inventario y de formato CSV.

## Capabilities

### Modified Capabilities

- `dashboard-y-reportes` incorpora la presentación alineada de los gráficos y la indicación del calendario en los filtros.

## Impact

Consultas y vistas del resumen, filtros del reporte de movimientos y pruebas de integración en PostgreSQL.
