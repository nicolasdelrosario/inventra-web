## 1. Acordar las visualizaciones
- [x] 1.1 Acordado: unidades de entradas/salidas por día UTC durante siete días (sin transferencias) y variantes con existencia positiva por almacén.
- [x] 1.2 Acordado: datos se refrescan al cargar dashboard; sin polling/filtros; tablas HTML paralelas, estados vacíos, permisos por métrica y aislamiento por tenant.
- [x] 1.3 La valoración aprobada para uso interno se muestra por separado y solo cuando está completa y el usuario tiene `VIEW_REPORTS`; no se incluye en los gráficos de actividad.
## 2. Implementación futura sujeta a aprobación
- [x] 2.1 Implementado sin dependencias, con tablas accesibles; verificación: `pnpm exec eslint` sobre archivos afectados, `pnpm exec tsc --noEmit`, `pnpm build` y `node --import tsx --test tests/*.test.ts` (90 aprobadas, 19 omitidas, 0 fallidas).
