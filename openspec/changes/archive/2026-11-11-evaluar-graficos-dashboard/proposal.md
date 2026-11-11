## Why

El dashboard necesita resumir la actividad reciente y dónde se concentra el inventario, sin mezclar unidades incompatibles ni revelar datos fuera del tenant.

## What Changes

- Mostrar unidades de entrada y salida por día en los últimos siete días calendario UTC, sin contar transferencias como entrada/salida comercial.
- Mostrar por almacén la cantidad de variantes con existencia positiva, no sumar unidades distintas.
- Respetar permisos de lectura, tenant y estados vacíos; acompañar cada gráfico con una tabla accesible equivalente.
- La valoración monetaria aprobada se muestra solo cuando esté completa; los gráficos no inventan datos ni requieren polling.

## Capabilities

### New Capabilities
- Ninguna.

### Modified Capabilities
- `dashboard-y-reportes`: posible presentación gráfica de métricas aprobadas, condicionada a acuerdo; no altera métricas actuales.

## Impact

Impacta consultas del dashboard y presentación. No añade dependencias ni cambia datos; todas las consultas son tenant-scoped.
