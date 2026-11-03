## Why

El dashboard requiere métricas de inventario definidas y verificables. Los reportes de inventario ya están implementados; se conserva ese alcance y se concreta el conjunto de métricas del dashboard sin publicar valoración hasta acordar su fórmula.

## What Changes

- Incorporar al dashboard conteos de productos, almacenes y alertas activas, además del conteo de productos con stock bajo según el mínimo global configurado.
- Conservar los reportes de inventario ya implementados, sus filtros y exportaciones, sin ampliar ni desmarcar sus tareas completadas.
- Asegurar coherencia entre stock actual, movimientos y kardex; reutilizar `corregir-filtros-y-exportacion` para filtros y exportación.
- Omitir la valoración del inventario hasta que se acuerden su fórmula y semántica.
- Excluir ventas, facturación e indicadores financieros no definidos; importes monetarios, si se aprueban, se expresarán en céntimos.
- Fuera de alcance: rediseño visual y métricas de negocio no sustentadas por el inventario actual.

## Acceptance Criteria

- El dashboard presenta conteos de productos, almacenes y alertas activas, y productos bajo su mínimo global, usando datos aislados por empresa; omite la valoración hasta acordar su fórmula.
- Los reportes de inventario aplican filtros pertinentes de fechas, almacén y producto y sus cantidades concuerdan con stock y kardex.
- La exportación contiene el mismo conjunto filtrado y autorizado que la consulta, siguiendo la capacidad aprobada en `corregir-filtros-y-exportacion`.
- No se incorporan ventas, facturación ni indicadores financieros no acordados.

## Capabilities

### New Capabilities
- `dashboard-y-reportes`: Consulta de estadísticas y reportes de inventario exportables.

### Modified Capabilities
- Ninguna.

## Impact

El alcance pendiente se limita a las métricas acordadas del dashboard. Los reportes y sus tareas ya completadas se preservan. Depende de `validar-aislamiento-multiempresa`, `unificar-operaciones-inventario`, `asegurar-kardex-e-historial` y `corregir-filtros-y-exportacion`.
