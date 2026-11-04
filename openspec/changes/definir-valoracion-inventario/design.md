## Contexto

`dashboard-y-reportes` requiere omitir la métrica mientras la fórmula no esté acordada. El cambio solo prepara el acuerdo y no debe hacer incompatible esa regla vigente por sí solo.

## Decisiones de diseño

- Mantener la omisión como comportamiento vigente y criterio de aceptación.
- Tratar método, fuentes de costo, legado, fecha efectiva, ajustes/devoluciones, precisión y agregación multi-almacén como decisiones bloqueantes para aprobación.
- Antes de implementar cualquier opción aprobada, revisar explícitamente la especificación principal y validar autorización, aislamiento tenant y consistencia con cantidades/historial.

## Riesgos

Una fórmula no acordada produciría cifras engañosas; no se define ni recomienda una en esta propuesta.
