## Why

El panel carga todas las alertas activas para mostrar cinco. Las consultas también reescriben todas las alertas activas aunque sus condiciones sigan iguales.

## What Changes

- Conservar las filas de las alertas que siguen activas con los mismos datos.
- Obtener en PostgreSQL el total exacto y hasta cinco alertas recientes, con orden estable en caso de empate.
- Ubicar el enlace al listado junto a la vista previa y mostrar ambos según el permiso de lectura.

## Capabilities

### Modified Capabilities

- `alertas-inventario` cubre la estabilidad de una reconciliación sin cambios y la actualización de una alerta activa.
- `dashboard-y-reportes` cubre la vista previa acotada con conteo completo.

## Impact

El cambio afecta al servicio de alertas y al panel. El listado completo, la API pública y el esquema de datos quedan fuera del alcance.
