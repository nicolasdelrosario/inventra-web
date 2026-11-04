## Why

La capacidad de reportes contempla exportación, pero los formatos y límites deben acordarse antes de ampliar capacidades. Esta propuesta evalúa PDF y Excel sin habilitarlos ni decidir formatos o límites.

## What Changes

- Identificar decisiones de producto, seguridad y capacidad necesarias para PDF/Excel.
- Mantener únicamente formatos ya aprobados; no habilitar PDF/Excel por esta propuesta.

## Capabilities

### New Capabilities
- Ninguna.

### Modified Capabilities
- `dashboard-y-reportes`: evaluar condicionalmente los formatos PDF y Excel preservando coherencia de filas y filtros.
- `filtros-y-exportacion`: potencial modificación de formatos admitidos, pendiente de acuerdo y revisión explícita.

## Impact

Impacto potencial futuro en generación y descarga de reportes. Sin cambios de código, API, dependencias ni formatos admitidos actuales.
