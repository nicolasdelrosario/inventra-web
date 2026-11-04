## Why

La reconciliación de alertas se ejecuta durante cada lectura de superficies y, según el hallazgo, recorre todos los candidatos y hace consultas por condición mientras mantiene un bloqueo por empresa. El coste crece con el volumen y puede serializar lecturas concurrentes; se busca reducir trabajo y consultas sin cambiar cuándo se reconcilia ni qué alertas ven usuarios.

## What Changes

- Optimizar la reconciliación para procesar los candidatos y persistir los cambios con menos consultas, manteniendo atomicidad, serialización por empresa e idempotencia.
- Preservar reglas actuales de alertas, acceso aislado por tenant, lectura por usuario y activación/resolución.
- Coordinar la métrica de alertas activas del dashboard con el resultado reconciliado y validar el comportamiento con un volumen reproducible, sin fijar objetivos de tiempo no medidos.

## Capabilities

### New Capabilities

### Modified Capabilities
- `alertas-inventario`: optimiza la reconciliación en las lecturas sin alterar semántica, permisos, tenant ni estado de lectura personal.
- `dashboard-y-reportes`: asegurar que el conteo de alertas activas del dashboard corresponda a las alertas reconciliadas y autorizadas.

## Impact

Impacto previsto en `src/models/inventory-alerts/queries.ts`, `src/models/inventory-alerts/mvc/service.ts` y la lectura de métricas en `src/app/(protected)/dashboard/page.tsx` / `src/models/dashboard/queries.ts`, además de pruebas focalizadas. No se anticipa cambio de API, esquema ni dependencias; confirmar durante implementación. Fuera de alcance: job programado, TTL/cache que difiera la reconciliación, cambios de reglas o migraciones de datos.
