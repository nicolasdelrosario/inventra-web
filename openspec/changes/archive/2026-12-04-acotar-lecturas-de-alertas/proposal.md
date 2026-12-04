## Why

La reconciliación descarga productos que cumplen su mínimo, lotes fuera de la ventana de vencimiento y alertas históricas que no pueden reactivarse en esa consulta. El trabajo de la aplicación crece con registros ajenos al resultado, incluso cuando las alertas visibles siguen iguales.

## What Changes

- Seleccionar en PostgreSQL los productos por debajo del mínimo y los lotes con saldo dentro de las fechas elegibles.
- Consultar únicamente las alertas activas y las alertas históricas cuya condición reaparece.
- Medir las filas devueltas por las tres lecturas con un conjunto de prueba determinista y reutilizar el criterio de mínimo global en el dashboard.

## Capabilities

### Modified Capabilities

- `alertas-inventario`: lecturas necesarias para reconciliar, resolver o reactivar notificaciones de la empresa activa.

## Impact

El cambio afecta las lecturas del servicio de alertas y el conteo de stock bajo del dashboard. Conserva el calendario de Lima, las lecturas por usuario, el historial, la transacción por empresa y el umbral de stock global. Se acepta el cambio si el conjunto de alertas coincide antes y después y la aplicación recibe menos filas en la prueba de volumen.
